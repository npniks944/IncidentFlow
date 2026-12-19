import test from 'node:test';
import assert from 'node:assert/strict';
import Incident from '../models/Incident.js';
import Engineer from '../models/Engineer.js';
import { calculateSlaDeadline, SLA_MINUTES_BY_SEVERITY } from '../utils/slaHelper.js';

test('Engineer model validates required fields', () => {
  const engineer = new Engineer({
    name: 'Aarav Mehta',
    email: 'aarav@incidentflow.io',
    department: 'Platform Engineering',
    role: 'SRE',
  });

  const error = engineer.validateSync();
  assert.equal(error, undefined);
  assert.equal(engineer.activeStatus, true);
});

test('Incident model validates required fields and defaults', () => {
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
  assert.equal(error, undefined);
  assert.equal(incident.status, 'Open');
  assert.equal(incident.versionNumber, 1);
});

test('calculateSlaDeadline computes severity-based deadline (30m/2h/8h/24h)', () => {
  const start = new Date('2026-01-01T00:00:00.000Z');
  const criticalDeadline = calculateSlaDeadline('Critical', start);
  const expectedMs = start.getTime() + SLA_MINUTES_BY_SEVERITY.Critical * 60 * 1000;
  assert.equal(criticalDeadline.getTime(), expectedMs);
  assert.equal(SLA_MINUTES_BY_SEVERITY.High, 120);
  assert.equal(SLA_MINUTES_BY_SEVERITY.Medium, 480);
  assert.equal(SLA_MINUTES_BY_SEVERITY.Low, 1440);
});

test('Incident model rejects invalid incidentId format and invalid timeline action', () => {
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
  assert.ok(error.errors.incidentId);
  assert.ok(error.errors['activityTimeline.0.action']);
});
