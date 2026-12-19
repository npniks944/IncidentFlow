import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAnalyticsFromIncidents } from '../services/incidentService.js';
import { validateCreateIncident, validateUpdateIncident } from '../validators/incidentValidator.js';
import { validateCreateEngineer } from '../validators/engineerValidator.js';

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

test('validateCreateIncident rejects missing required fields', () => {
  const req = { body: { title: '' } };
  const res = createMockRes();
  let nextCalled = false;

  validateCreateIncident(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
  assert.ok(res.body.errors.length >= 3);
});

test('validateUpdateIncident rejects missing versionNumber and invalid severity/status', () => {
  const req = { body: { severity: 'SEV99', status: 'Unknown' } };
  const res = createMockRes();
  let nextCalled = false;

  validateUpdateIncident(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.errors.length, 3);
});

test('validateCreateEngineer passes with valid payload', () => {
  const req = {
    body: {
      name: 'Priya Nair',
      email: 'priya@incidentflow.io',
      department: 'Core Infrastructure',
      role: 'Staff DevOps Engineer',
    },
  };
  const res = createMockRes();
  let nextCalled = false;

  validateCreateEngineer(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, 200);
});

test('computeAnalyticsFromIncidents calculates SLA, MTTA, and MTTR', () => {
  const now = new Date('2026-01-01T12:00:00.000Z');
  const incidents = [
    {
      severity: 'SEV1',
      status: 'Resolved',
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
      acknowledgedAt: new Date('2026-01-01T10:10:00.000Z'),
      resolvedAt: new Date('2026-01-01T10:40:00.000Z'),
      slaDeadline: new Date('2026-01-01T11:00:00.000Z'),
    },
    {
      severity: 'SEV2',
      status: 'Investigating',
      createdAt: new Date('2026-01-01T06:00:00.000Z'),
      acknowledgedAt: new Date('2026-01-01T06:20:00.000Z'),
      resolvedAt: null,
      slaDeadline: new Date('2026-01-01T10:00:00.000Z'), // breached relative to now
    },
  ];

  const analytics = computeAnalyticsFromIncidents(incidents, now);

  assert.equal(analytics.totalIncidents, 2);
  assert.equal(analytics.openIncidents, 1);
  assert.equal(analytics.resolvedIncidents, 1);
  assert.equal(analytics.slaBreachedActive, 1);
  assert.equal(analytics.slaComplianceRate, 100);
  assert.equal(analytics.mttaMinutes, 15);
  assert.equal(analytics.mttrMinutes, 40);
  assert.equal(analytics.bySeverity.SEV1, 1);
  assert.equal(analytics.bySeverity.SEV2, 1);
});
