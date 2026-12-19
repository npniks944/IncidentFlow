/**
 * Severity-based SLA resolution targets in hours.
 */
export const SLA_HOURS_BY_SEVERITY = {
  SEV1: 1,
  SEV2: 4,
  SEV3: 24,
  SEV4: 72,
};

/**
 * Calculates an SLA deadline Date from a given start timestamp and severity.
 */
export const calculateSlaDeadline = (severity, startTime = new Date()) => {
  const hours = SLA_HOURS_BY_SEVERITY[severity] ?? SLA_HOURS_BY_SEVERITY.SEV3;
  return new Date(startTime.getTime() + hours * 60 * 60 * 1000);
};
