/**
 * Severity-based SLA resolution targets in minutes.
 */
export const SLA_MINUTES_BY_SEVERITY = {
  Critical: 30,
  High: 120,
  Medium: 480,
  Low: 1440,
};

/**
 * Calculates an SLA deadline Date from a given start timestamp and severity.
 */
export const calculateSlaDeadline = (severity, startTime = new Date()) => {
  const minutes = SLA_MINUTES_BY_SEVERITY[severity] ?? SLA_MINUTES_BY_SEVERITY.Medium;
  return new Date(startTime.getTime() + minutes * 60 * 1000);
};
