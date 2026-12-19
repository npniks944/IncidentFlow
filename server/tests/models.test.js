import test from 'node:test';
import assert from 'node:assert/strict';
import Incident from '../models/Incident.js';
import Engineer from '../models/Engineer.js';
import { calculateSlaDeadline, SLA_HOURS_BY_SEVERITY } from '../utils/slaHelper.js';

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
  const deadline = calculateSlaDeadline('SEV1');
  const incident = new Incident({
    incidentId: 'INC-9999',
    title: 'Database connection pool exhausted',
    description: 'Primary pool reached max connections.',
    affectedService: 'orders-db',
    severity: 'SEV1',
    slaDeadline: deadline,
  });

  const error = incident.validateSync();
  assert.equal(error, undefined);
  assert.equal(incident.status, 'Open');
  assert.equal(incident.versionNumber, 1);
});

test('calculateSlaDeadline computes severity-based deadline', () => {
  const start = new Date('2026-01-01T00:00:00.000Z');
  const sev1Deadline = calculateSlaDeadline('SEV1', start);
  const expectedMs = start.getTime() + SLA_HOURS_BY_SEVERITY.SEV1 * 60 * 60 * 1000;
  assert.equal(sev1Deadline.getTime(), expectedMs);
});
