import Engineer from '../models/Engineer.js';
import Incident from '../models/Incident.js';

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

export const listEngineers = async (query = {}) => {
  const filter = { deleted: { $ne: true } };
  if (query.activeStatus !== undefined) {
    filter.activeStatus = query.activeStatus === 'true' || query.activeStatus === true;
  }

  const [engineers, activeIncidentCounts] = await Promise.all([
    Engineer.find(filter).sort({ name: 1 }).lean(),
    Incident.aggregate([
      {
        $match: {
          deleted: { $ne: true },
          assignedEngineer: { $ne: null },
          status: { $nin: ['Resolved', 'Closed'] },
        },
      },
      { $group: { _id: '$assignedEngineer', activeIncidents: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(
    activeIncidentCounts.map((entry) => [entry._id.toString(), entry.activeIncidents])
  );

  return engineers.map((eng) => ({
    ...eng,
    activeIncidents: countMap.get(eng._id.toString()) || 0,
  }));
};

export const getEngineerById = async (id) => {
  const engineer = await Engineer.findOne({ _id: id, deleted: { $ne: true } }).lean();
  if (!engineer) {
    throw createHttpError(404, `Engineer '${id}' not found`);
  }
  return engineer;
};

export const createEngineer = async (payload) => {
  const existing = await Engineer.findOne({
    email: payload.email.trim().toLowerCase(),
    deleted: { $ne: true },
  }).lean();
  if (existing) {
    throw createHttpError(409, 'An engineer with this email already exists');
  }

  return Engineer.create({
    name: payload.name.trim(),
    email: payload.email.trim().toLowerCase(),
    department: payload.department.trim(),
    role: payload.role.trim(),
    activeStatus: payload.activeStatus !== undefined ? Boolean(payload.activeStatus) : true,
  });
};

export const updateEngineer = async (id, payload) => {
  const engineer = await Engineer.findOne({ _id: id, deleted: { $ne: true } });
  if (!engineer) {
    throw createHttpError(404, `Engineer '${id}' not found`);
  }

  if (payload.name !== undefined) engineer.name = payload.name.trim();
  if (payload.department !== undefined) engineer.department = payload.department.trim();
  if (payload.role !== undefined) engineer.role = payload.role.trim();
  if (payload.activeStatus !== undefined) engineer.activeStatus = Boolean(payload.activeStatus);

  await engineer.save();
  return engineer;
};
