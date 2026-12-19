const VALID_SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];
const VALID_STATUSES = [
  'Open',
  'Acknowledged',
  'Investigating',
  'Identified',
  'Monitoring',
  'Resolved',
  'Closed',
];

export const validateCreateIncident = (req, res, next) => {
  const { title, description, affectedService, severity } = req.body;
  const errors = [];

  if (!title || typeof title !== 'string' || !title.trim()) {
    errors.push('Title is required');
  } else if (title.trim().length > 200) {
    errors.push('Title must be 200 characters or fewer');
  }

  if (!description || typeof description !== 'string' || !description.trim()) {
    errors.push('Description is required');
  }

  if (!affectedService || typeof affectedService !== 'string' || !affectedService.trim()) {
    errors.push('Affected service is required');
  }

  if (severity !== undefined && !VALID_SEVERITIES.includes(severity)) {
    errors.push(`Severity must be one of: ${VALID_SEVERITIES.join(', ')}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  return next();
};

export const validateUpdateIncident = (req, res, next) => {
  const { severity, status, title, versionNumber } = req.body;
  const errors = [];

  if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
    errors.push('Title cannot be empty');
  }

  if (severity !== undefined && !VALID_SEVERITIES.includes(severity)) {
    errors.push(`Severity must be one of: ${VALID_SEVERITIES.join(', ')}`);
  }

  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push(`Status must be one of: ${VALID_STATUSES.join(', ')}`);
  }

  if (versionNumber !== undefined && (!Number.isInteger(versionNumber) || versionNumber < 1)) {
    errors.push('versionNumber must be a positive integer');
  }

  if (errors.length > 0) {
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  return next();
};

export const validateTimelineNote = (req, res, next) => {
  const { description } = req.body;
  if (!description || typeof description !== 'string' || !description.trim()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: ['Note description is required'],
    });
  }
  return next();
};
