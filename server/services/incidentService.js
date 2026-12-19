import mongoose from 'mongoose';
import Incident from '../models/Incident.js';
import Engineer from '../models/Engineer.js';
import Counter from '../models/Counter.js';
import { calculateSlaDeadline } from '../utils/slaHelper.js';

const ACKNOWLEDGED_STATUSES = new Set(['Acknowledged', 'Investigating', 'Resolved']);
const RESOLVED_STATUSES = new Set(['Resolved']);

export const ALLOWED_TRANSITIONS = {
  Open: ['Acknowledged'],
  Acknowledged: ['Investigating'],
  Investigating: ['Resolved'],
  Resolved: [],
};

const ALLOWED_SORT_FIELDS = new Set(['createdAt', 'slaDeadline', 'severity', 'status', 'incidentId']);

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const MAX_TIMELINE_ENTRIES = 100;

const capTimeline = (timeline) =>
  Array.isArray(timeline) ? timeline.slice(-MAX_TIMELINE_ENTRIES) : [];

export const isValidTransition = (from, to) => {
  if (from === to) return true;
  return (ALLOWED_TRANSITIONS[from] || []).includes(to);
};

/**
 * Atomically generates the next sequential Incident ID (e.g. INC-1001).
 */
export const generateNextIncidentId = async () => {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'incidentId' },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  return `INC-${counter.seq}`;
};

const findIncidentByIdentifier = async (identifier) => {
  if (mongoose.Types.ObjectId.isValid(identifier)) {
    const byId = await Incident.findOne({ _id: identifier, deleted: { $ne: true } });
    if (byId) return byId;
  }
  return Incident.findOne({ incidentId: identifier.toUpperCase(), deleted: { $ne: true } });
};

export const listIncidents = async (query = {}) => {
  const {
    severity,
    status,
    affectedService,
    assignedEngineer,
    search,
    slaBreached,
    page = 1,
    limit = 20,
    sortBy = 'createdAt',
    order = 'desc',
  } = query;

  const filter = { deleted: { $ne: true } };

  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (affectedService) filter.affectedService = affectedService.toLowerCase();
  if (assignedEngineer) filter.assignedEngineer = assignedEngineer;

  if (slaBreached === 'true') {
    filter.slaDeadline = { $lt: new Date() };
    filter.status = { $ne: 'Resolved' };
  }

  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { incidentId: regex },
      { title: regex },
      { description: regex },
      { affectedService: regex },
    ];
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
  const safeSortBy = ALLOWED_SORT_FIELDS.has(sortBy) ? sortBy : 'createdAt';
  const sortOrder = order === 'asc' ? 1 : -1;

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .populate('assignedEngineer', 'name email department role activeStatus')
      .sort({ [safeSortBy]: sortOrder })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Incident.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  };
};

export const getIncidentById = async (identifier) => {
  const incident = await findIncidentByIdentifier(identifier);
  if (!incident) {
    throw createHttpError(404, `Incident '${identifier}' not found`);
  }
  await incident.populate('assignedEngineer', 'name email department role activeStatus');
  return incident;
};

export const createIncident = async (payload) => {
  const {
    title,
    description,
    affectedService,
    severity = 'Medium',
    assignedEngineer = null,
    performedBy = 'System',
  } = payload;

  let engineerDoc = null;
  if (assignedEngineer) {
    engineerDoc = await Engineer.findOne({
      _id: assignedEngineer,
      deleted: { $ne: true },
      activeStatus: true,
    }).lean();
    if (!engineerDoc) {
      throw createHttpError(400, 'Assigned engineer not found or inactive');
    }
  }

  const now = new Date();
  const incidentId = await generateNextIncidentId();
  const slaDeadline = calculateSlaDeadline(severity, now);

  const timeline = [
    {
      action: 'CREATED',
      description: `Incident ${incidentId} reported for ${affectedService.trim().toLowerCase()} (${severity}).`,
      performedBy,
      timestamp: now,
    },
  ];

  if (engineerDoc) {
    timeline.push({
      action: 'ASSIGNED',
      description: `Assigned to ${engineerDoc.name}.`,
      performedBy,
      timestamp: now,
    });
  }

  const incident = await Incident.create({
    incidentId,
    title: title.trim(),
    description: description.trim(),
    affectedService: affectedService.trim().toLowerCase(),
    severity,
    status: 'Open',
    assignedEngineer: engineerDoc ? engineerDoc._id : null,
    slaDeadline,
    activityTimeline: capTimeline(timeline),
    versionNumber: 1,
  });

  await incident.populate('assignedEngineer', 'name email department role activeStatus');
  return incident;
};

export const computeIncidentChanges = (incident, payload, engineerDoc = null) => {
  const $set = {};
  const timelineEntries = [];
  const now = new Date();

  if (payload.title !== undefined) {
    const title = payload.title.trim();
    if (title !== incident.title) {
      $set.title = title;
    }
  }

  if (payload.description !== undefined) {
    const description = payload.description.trim();
    if (description !== incident.description) {
      $set.description = description;
    }
  }

  if (payload.affectedService !== undefined) {
    const affectedService = payload.affectedService.trim().toLowerCase();
    if (affectedService !== incident.affectedService) {
      $set.affectedService = affectedService;
    }
  }

  if (payload.severity !== undefined && payload.severity !== incident.severity) {
    $set.severity = payload.severity;
    $set.slaDeadline = calculateSlaDeadline(payload.severity, incident.createdAt || now);
    timelineEntries.push({
      action: 'SEVERITY_UPDATED',
      description: `Severity changed from ${incident.severity} to ${payload.severity}. SLA deadline recalculated.`,
      performedBy: payload.performedBy || 'System',
      timestamp: now,
    });
  }

  if (payload.assignedEngineer !== undefined) {
    const prevId = incident.assignedEngineer ? incident.assignedEngineer.toString() : null;
    if (payload.assignedEngineer === null || payload.assignedEngineer === '') {
      if (prevId !== null) {
        $set.assignedEngineer = null;
        timelineEntries.push({
          action: 'UNASSIGNED',
          description: 'Engineer assignment cleared.',
          performedBy: payload.performedBy || 'System',
          timestamp: now,
        });
      }
    } else if (payload.assignedEngineer !== prevId) {
      $set.assignedEngineer = new mongoose.Types.ObjectId(payload.assignedEngineer);
      timelineEntries.push({
        action: 'ASSIGNED',
        description: `Assigned to ${engineerDoc ? engineerDoc.name : payload.assignedEngineer}.`,
        performedBy: payload.performedBy || 'System',
        timestamp: now,
      });
    }
  }

  if (payload.resolutionNotes !== undefined) {
    const resolutionNotes = payload.resolutionNotes.trim();
    if (resolutionNotes !== incident.resolutionNotes) {
      $set.resolutionNotes = resolutionNotes;
    }
  }

  if (payload.status !== undefined && payload.status !== incident.status) {
    if (!isValidTransition(incident.status, payload.status)) {
      throw createHttpError(
        400,
        `Invalid status transition from ${incident.status} to ${payload.status}`
      );
    }

    if (payload.status === 'Resolved') {
      const effectiveNotes =
        $set.resolutionNotes !== undefined ? $set.resolutionNotes : incident.resolutionNotes;
      if (!effectiveNotes || !effectiveNotes.trim()) {
        throw createHttpError(400, 'Resolution notes are required when resolving an incident');
      }
    }

    $set.status = payload.status;

    if (ACKNOWLEDGED_STATUSES.has(payload.status) && !incident.acknowledgedAt) {
      $set.acknowledgedAt = now;
    }
    if (RESOLVED_STATUSES.has(payload.status) && !incident.resolvedAt) {
      $set.resolvedAt = now;
    }

    timelineEntries.push({
      action: 'STATUS_CHANGED',
      description: `Status transitioned from ${incident.status} to ${payload.status}.`,
      performedBy: payload.performedBy || 'System',
      timestamp: now,
    });
  }

  return { $set, timelineEntries };
};

export const updateIncident = async (identifier, payload) => {
  const incident = await findIncidentByIdentifier(identifier);
  if (!incident) {
    throw createHttpError(404, `Incident '${identifier}' not found`);
  }

  if (payload.versionNumber !== incident.versionNumber) {
    throw createHttpError(
      409,
      `Version conflict: expected ${incident.versionNumber}, received ${payload.versionNumber}`
    );
  }

  let engineerDoc = null;
  if (
    payload.assignedEngineer !== undefined &&
    payload.assignedEngineer !== null &&
    payload.assignedEngineer !== ''
  ) {
    engineerDoc = await Engineer.findOne({
      _id: payload.assignedEngineer,
      deleted: { $ne: true },
      activeStatus: true,
    }).lean();
    if (!engineerDoc) {
      throw createHttpError(400, 'Assigned engineer not found or inactive');
    }
  }

  const { $set, timelineEntries } = computeIncidentChanges(incident, payload, engineerDoc);

  const hasChanges = Object.keys($set).length > 0 || timelineEntries.length > 0;
  if (!hasChanges) {
    await incident.populate('assignedEngineer', 'name email department role activeStatus');
    return incident;
  }

  const update = {
    $set,
    $inc: { versionNumber: 1 },
  };

  if (timelineEntries.length > 0) {
    update.$push = {
      activityTimeline: {
        $each: timelineEntries,
        $slice: -MAX_TIMELINE_ENTRIES,
      },
    };
  }

  const result = await Incident.findOneAndUpdate(
    { _id: incident._id, versionNumber: payload.versionNumber, deleted: { $ne: true } },
    update,
    { new: true, runValidators: true }
  );

  if (!result) {
    throw createHttpError(409, 'Version conflict: the incident was modified by another user');
  }

  await result.populate('assignedEngineer', 'name email department role activeStatus');
  return result;
};

export const updateIncidentStatus = async (identifier, payload) => {
  const { status, resolutionNotes, performedBy, versionNumber } = payload;
  return updateIncident(identifier, {
    status,
    ...(resolutionNotes !== undefined ? { resolutionNotes } : {}),
    performedBy,
    versionNumber,
  });
};

export const assignIncidentEngineer = async (identifier, payload) => {
  const { assignedEngineer, performedBy, versionNumber } = payload;
  return updateIncident(identifier, {
    assignedEngineer,
    performedBy,
    versionNumber,
  });
};

export const addTimelineNote = async (
  identifier,
  { description, performedBy = 'Engineer', performedById = null }
) => {
  const incident = await findIncidentByIdentifier(identifier);
  if (!incident) {
    throw createHttpError(404, `Incident '${identifier}' not found`);
  }

  const entry = {
    action: 'NOTE_ADDED',
    description: description.trim(),
    performedBy,
    performedById,
    timestamp: new Date(),
  };

  const result = await Incident.findOneAndUpdate(
    { _id: incident._id, deleted: { $ne: true } },
    {
      $push: {
        activityTimeline: {
          $each: [entry],
          $slice: -MAX_TIMELINE_ENTRIES,
        },
      },
      $inc: { versionNumber: 1 },
    },
    { new: true, runValidators: true }
  );

  if (!result) {
    throw createHttpError(404, `Incident '${identifier}' not found`);
  }

  await result.populate('assignedEngineer', 'name email department role activeStatus');
  return result;
};

export const deleteIncident = async (identifier) => {
  const incident = await findIncidentByIdentifier(identifier);
  if (!incident) {
    throw createHttpError(404, `Incident '${identifier}' not found`);
  }
  await Incident.updateOne(
    { _id: incident._id },
    { $set: { deleted: true }, $inc: { versionNumber: 1 } }
  );
  return { deletedId: incident.incidentId };
};

export const computeAnalyticsFromIncidents = (incidents, now = new Date()) => {
  const total = incidents.length;
  const bySeverity = { Critical: 0, High: 0, Medium: 0, Low: 0 };
  const byStatus = { Open: 0, Acknowledged: 0, Investigating: 0, Resolved: 0 };

  let activeIncidents = 0;
  let resolvedIncidents = 0;
  let criticalIncidents = 0;
  let slaBreaches = 0;
  let slaMetResolved = 0;

  let ackDurationSumMs = 0;
  let ackCount = 0;
  let resolveDurationSumMs = 0;
  let resolveCount = 0;

  for (const inc of incidents) {
    if (bySeverity[inc.severity] !== undefined) {
      bySeverity[inc.severity] += 1;
    }
    if (inc.severity === 'Critical') {
      criticalIncidents += 1;
    }
    byStatus[inc.status] = (byStatus[inc.status] || 0) + 1;

    const isResolved = RESOLVED_STATUSES.has(inc.status);
    if (isResolved) {
      resolvedIncidents += 1;
      if (inc.resolvedAt && inc.slaDeadline) {
        if (new Date(inc.resolvedAt) <= new Date(inc.slaDeadline)) {
          slaMetResolved += 1;
        } else {
          slaBreaches += 1;
        }
      }
    } else {
      activeIncidents += 1;
      if (inc.slaDeadline && new Date(inc.slaDeadline) < now) {
        slaBreaches += 1;
      }
    }

    if (inc.acknowledgedAt && inc.createdAt) {
      ackDurationSumMs += Math.max(0, new Date(inc.acknowledgedAt) - new Date(inc.createdAt));
      ackCount += 1;
    }

    if (inc.resolvedAt && inc.createdAt) {
      resolveDurationSumMs += Math.max(0, new Date(inc.resolvedAt) - new Date(inc.createdAt));
      resolveCount += 1;
    }
  }

  const mttaMinutes = ackCount > 0 ? Math.round(ackDurationSumMs / ackCount / 60000) : 0;
  const mttrMinutes = resolveCount > 0 ? Math.round(resolveDurationSumMs / resolveCount / 60000) : 0;
  const resolutionPercentage =
    total > 0 ? Number(((resolvedIncidents / total) * 100).toFixed(1)) : 0;
  const slaComplianceRate =
    resolvedIncidents > 0 ? Number(((slaMetResolved / resolvedIncidents) * 100).toFixed(1)) : 100;

  return {
    totalIncidents: total,
    activeIncidents,
    openIncidents: activeIncidents,
    resolvedIncidents,
    criticalIncidents,
    slaBreaches,
    slaBreachedActive: slaBreaches,
    resolutionPercentage,
    slaComplianceRate,
    mttaMinutes,
    mttrMinutes,
    bySeverity,
    byStatus,
  };
};

export const computeDailyTrends = (incidents, days = 14, now = new Date()) => {
  const safeDays = Math.min(90, Math.max(1, Number.parseInt(days, 10) || 14));
  const buckets = new Map();

  for (let i = safeDays - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, { date: key, created: 0, resolved: 0, breached: 0 });
  }

  for (const inc of incidents) {
    if (inc.createdAt) {
      const createdKey = new Date(inc.createdAt).toISOString().slice(0, 10);
      if (buckets.has(createdKey)) {
        buckets.get(createdKey).created += 1;
        const isResolved = RESOLVED_STATUSES.has(inc.status);
        const breached =
          inc.slaDeadline &&
          ((isResolved && inc.resolvedAt && new Date(inc.resolvedAt) > new Date(inc.slaDeadline)) ||
            (!isResolved && new Date(inc.slaDeadline) < now));
        if (breached) {
          buckets.get(createdKey).breached += 1;
        }
      }
    }
    if (inc.resolvedAt) {
      const resolvedKey = new Date(inc.resolvedAt).toISOString().slice(0, 10);
      if (buckets.has(resolvedKey)) {
        buckets.get(resolvedKey).resolved += 1;
      }
    }
  }

  return Array.from(buckets.values());
};

export const getIncidentAnalytics = async () => {
  const incidents = await Incident.find({ deleted: { $ne: true } })
    .select('severity status slaDeadline createdAt acknowledgedAt resolvedAt')
    .lean();
  return computeAnalyticsFromIncidents(incidents);
};

export const getIncidentTrends = async (days = 14) => {
  const incidents = await Incident.find({ deleted: { $ne: true } })
    .select('status slaDeadline createdAt resolvedAt')
    .lean();
  return computeDailyTrends(incidents, days);
};
