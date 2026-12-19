import { describe, it, expect } from 'vitest';
import Incident from '../models/Incident.js';
import Engineer from '../models/Engineer.js';
import { calculateSlaDeadline, SLA_MINUTES_BY_SEVERITY } from '../utils/slaHelper.js';

describe('Mongoose Models & SLA Helper', () => {
  it('validates Engineer required fields and defaults', () => {
    const engineer = new Engineer({
      name: 'Aarav Mehta',
      email: 'aarav@incidentflow.io',
      department: 'Platform Engineering',
      role: 'SRE',
    });

    const error = engineer.validateSync();
    expect(error).toBeUndefined();
    expect(engineer.activeStatus).toBe(true);
  });

  it('validates Incident required fields and defaults', () => {
    const deadline = calculateSlaDeadline('Critical');
    const incident = new Incident({
      incidentId: 'INC-9999',
      title: 'Database connection pool exhausted',
      description: 'Primary pool reached max connections.',
      affectedService: 'orders-db',
      severity: 'Critical',
      slaDeadline: deadline,
    });

    const error = incident.validateSync();
    expect(error).toBeUndefined();
    expect(incident.status).toBe('Open');
    expect(incident.versionNumber).toBe(1);
  });

  it('computes severity-based SLA deadlines (30m / 2h / 8h / 24h)', () => {
    const start = new Date('2026-01-01T00:00:00.000Z');
    const criticalDeadline = calculateSlaDeadline('Critical', start);
    expect(criticalDeadline.getTime()).toBe(
      start.getTime() + SLA_MINUTES_BY_SEVERITY.Critical * 60 * 1000
    );
    expect(SLA_MINUTES_BY_SEVERITY.High).toBe(120);
    expect(SLA_MINUTES_BY_SEVERITY.Medium).toBe(480);
    expect(SLA_MINUTES_BY_SEVERITY.Low).toBe(1440);
  });

  it('rejects invalid incidentId format and invalid timeline action', () => {
    const incident = new Incident({
      incidentId: 'BAD-ID',
      title: 'Valid Title',
      description: 'Valid description',
      affectedService: 'auth-service',
      severity: 'High',
      slaDeadline: new Date(),
      activityTimeline: [{ action: 'INVALID_ACTION', description: 'Nope' }],
    });

    const error = incident.validateSync();
    expect(error.errors.incidentId).toBeDefined();
    expect(error.errors['activityTimeline.0.action']).toBeDefined();
  });
});
