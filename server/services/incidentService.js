import mongoose from 'mongoose';
import Incident from '../models/Incident.js';
import Engineer from '../models/Engineer.js';
import { calculateSlaDeadline } from '../utils/slaHelper.js';

const ACKNOWLEDGED_STATUSES = new Set([
  'Acknowledged',
  'Investigating',
  'Identified',
  'Monitoring',
  'Resolved',
  'Closed',
]);

const RESOLVED_STATUSES = new Set(['Resolved', 'Closed']);

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

/**
 * Generates the next sequential Incident ID (e.g. INC-1021).
 */
export const generateNextIncidentId = async () => {
  const latest = await Incident.findOne({ incidentId: /^INC-\d+$/ })
    .sort({ createdAt: -1 })
    .select('incidentId')
    .lean();

  if (!latest) return 'INC-1001';

  const match = latest.incidentId.match(/^INC-(\d+)$/);
  const nextNum = match ? Number.parseInt(match[1], 10) + 1 : 1001;
  return `INC-${nextNum}`;
};

const findIncidentByIdentifier = async (identifier) => {
  if (mongoose.Types.ObjectId.isValid(identifier)) {
    const byId = await Incident.findById(identifier);
    if (byId) return byId;
  }
  return Incident.findOne({ incidentId: identifier.toUpperCase() });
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

  const filter = {};

  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (affectedService) filter.affectedService = affectedService;
  if (assignedEngineer) filter.assignedEngineer = assignedEngineer;

  if (slaBreached === 'true') {
    filter.slaDeadline = { $lt: new Date() };
    filter.status = { $nin: ['Resolved', 'Closed'] };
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
  const sortOrder = order === 'asc' ? 1 : -1;

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .populate('assignedEngineer', 'name email department role activeStatus')
      .sort({ [sortBy]: sortOrder })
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
    severity = 'SEV3',
    assignedEngineer = null,
    performedBy = 'System',
  } = payload;

  let engineerDoc = null;
  if (assignedEngineer) {
    engineerDoc = await Engineer.findById(assignedEngineer).lean();
    if (!engineerDoc) {
      throw createHttpError(400, 'Assigned engineer not found');
    }
  }

  const now = new Date();
  const incidentId = await generateNextIncidentId();
  const slaDeadline = calculateSlaDeadline(severity, now);

  const timeline = [
    {
      action: 'CREATED',
      description: `Incident ${incidentId} reported for ${affectedService.trim()} (${severity}).`,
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
    affectedService: affectedService.trim(),
    severity,
    status: 'Open',
    assignedEngineer: engineerDoc ? engineerDoc._id : null,
    slaDeadline,
    activityTimeline: timeline,
    versionNumber: 1,
  });

  await incident.populate('assignedEngineer', 'name email department role activeStatus');
  return incident;
};

export const updateIncident = async (identifier, payload) => {
  const incident = await findIncidentByIdentifier(identifier);
  if (!incident) {
    throw createHttpError(404, `Incident '${identifier}' not found`);
  }

  if (payload.versionNumber !== undefined && payload.versionNumber !== incident.versionNumber) {
    throw createHttpError(
      409,
      `Version conflict: expected ${incident.versionNumber}, received ${payload.versionNumber}`
    );
  }

  const actor = payload.performedBy || 'System';
  const now = new Date();

  if (payload.title !== undefined) incident.title = payload.title.trim();
  if (payload.description !== undefined) incident.description = payload.description.trim();
  if (payload.affectedService !== undefined) incident.affectedService = payload.affectedService.trim();

  if (payload.severity !== undefined && payload.severity !== incident.severity) {
    const prevSeverity = incident.severity;
    incident.severity = payload.severity;
    incident.slaDeadline = calculateSlaDeadline(payload.severity, incident.createdAt || now);
    incident.activityTimeline.push({
      action: 'SEVERITY_UPDATED',
      description: `Severity changed from ${prevSeverity} to ${payload.severity}. SLA deadline recalculated.`,
      performedBy: actor,
      timestamp: now,
    });
  }

  if (payload.assignedEngineer !== undefined) {
    const prevId = incident.assignedEngineer ? incident.assignedEngineer.toString() : null;
    if (payload.assignedEngineer === null || payload.assignedEngineer === '') {
      if (prevId !== null) {
        incident.assignedEngineer = null;
        incident.activityTimeline.push({
          action: 'UNASSIGNED',
          description: 'Engineer assignment cleared.',
          performedBy: actor,
          timestamp: now,
        });
      }
    } else if (payload.assignedEngineer !== prevId) {
      const engineerDoc = await Engineer.findById(payload.assignedEngineer).lean();
      if (!engineerDoc) {
        throw createHttpError(400, 'Assigned engineer not found');
      }
      incident.assignedEngineer = engineerDoc._id;
      incident.activityTimeline.push({
        action: 'ASSIGNED',
        description: `Assigned to ${engineerDoc.name}.`,
        performedBy: actor,
        timestamp: now,
      });
    }
  }

  if (payload.resolutionNotes !== undefined) {
    incident.resolutionNotes = payload.resolutionNotes.trim();
  }

  if (payload.status !== undefined && payload.status !== incident.status) {
    const prevStatus = incident.status;
    incident.status = payload.status;

    if (ACKNOWLEDGED_STATUSES.has(payload.status) && !incident.acknowledgedAt) {
      incident.acknowledgedAt = now;
    }

    if (RESOLVED_STATUSES.has(payload.status) && !incident.resolvedAt) {
      incident.resolvedAt = now;
    } else if (!RESOLVED_STATUSES.has(payload.status) && incident.resolvedAt) {
      incident.resolvedAt = null;
    }

    incident.activityTimeline.push({
      action: 'STATUS_CHANGED',
      description: `Status transitioned from ${prevStatus} to ${payload.status}.`,
      performedBy: actor,
      timestamp: now,
    });
  }

  incident.versionNumber += 1;
  await incident.save();
  await incident.populate('assignedEngineer', 'name email department role activeStatus');
  return incident;
};

export const addTimelineNote = async (identifier, { description, performedBy = 'Engineer' }) => {
  const incident = await findIncidentByIdentifier(identifier);
  if (!incident) {
    throw createHttpError(404, `Incident '${identifier}' not found`);
  }

  incident.activityTimeline.push({
    action: 'NOTE_ADDED',
    description: description.trim(),
    performedBy,
    timestamp: new Date(),
  });
  incident.versionNumber += 1;

  await incident.save();
  await incident.populate('assignedEngineer', 'name email department role activeStatus');
  return incident;
};

export const deleteIncident = async (identifier) => {
  const incident = await findIncidentByIdentifier(identifier);
  if (!incident) {
    throw createHttpError(404, `Incident '${identifier}' not found`);
  }
  await incident.deleteOne();
  return { deletedId: incident.incidentId };
};

export const computeAnalyticsFromIncidents = (incidents, now = new Date()) => {
  const total = incidents.length;
  const bySeverity = { SEV1: 0, SEV2: 0, SEV3: 0, SEV4: 0 };
  const byStatus = {};

  let openCount = 0;
  let resolvedCount = 0;
  let slaBreachedActive = 0;
  let slaMetResolved = 0;

  let ackDurationSumMs = 0;
  let ackCount = 0;
  let resolveDurationSumMs = 0;
  let resolveCount = 0;

  for (const inc of incidents) {
    if (bySeverity[inc.severity] !== undefined) {
      bySeverity[inc.severity] += 1;
    }
    byStatus[inc.status] = (byStatus[inc.status] || 0) + 1;

    const isResolved = RESOLVED_STATUSES.has(inc.status);
    if (isResolved) {
      resolvedCount += 1;
      if (inc.resolvedAt && inc.slaDeadline && new Date(inc.resolvedAt) <= new Date(inc.slaDeadline)) {
        slaMetResolved += 1;
      }
    } else {
      openCount += 1;
      if (inc.slaDeadline && new Date(inc.slaDeadline) < now) {
        slaBreachedActive += 1;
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
  const slaComplianceRate =
    resolvedCount > 0 ? Number(((slaMetResolved / resolvedCount) * 100).toFixed(1)) : 100;

  return {
    totalIncidents: total,
    openIncidents: openCount,
    resolvedIncidents: resolvedCount,
    slaBreachedActive,
    slaComplianceRate,
    mttaMinutes,
    mttrMinutes,
    bySeverity,
    byStatus,
  };
};

export const getIncidentAnalytics = async () => {
  const incidents = await Incident.find()
    .select('severity status slaDeadline createdAt acknowledgedAt resolvedAt')
    .lean();
  return computeAnalyticsFromIncidents(incidents);
};
