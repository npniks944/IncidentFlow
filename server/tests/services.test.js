import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAnalyticsFromIncidents,
  computeDailyTrends,
  computeIncidentChanges,
  isValidTransition,
} from '../services/incidentService.js';
import {
  validateCreateIncident,
  validateUpdateIncident,
  validateStatusUpdate,
  validateAssignEngineer,
} from '../validators/incidentValidator.js';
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

test('validateStatusUpdate and validateAssignEngineer enforce required fields', () => {
  const statusRes = createMockRes();
  validateStatusUpdate({ body: { status: 'Invalid' } }, statusRes, () => {});
  assert.equal(statusRes.statusCode, 400);

  const assignRes = createMockRes();
  validateAssignEngineer({ body: {} }, assignRes, () => {});
  assert.equal(assignRes.statusCode, 400);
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

test('isValidTransition enforces Open -> Acknowledged -> Investigating -> Resolved', () => {
  assert.equal(isValidTransition('Open', 'Acknowledged'), true);
  assert.equal(isValidTransition('Acknowledged', 'Investigating'), true);
  assert.equal(isValidTransition('Investigating', 'Resolved'), true);

  assert.equal(isValidTransition('Open', 'Resolved'), false);
  assert.equal(isValidTransition('Open', 'Investigating'), false);
  assert.equal(isValidTransition('Resolved', 'Open'), false);
});

test('computeAnalyticsFromIncidents calculates SLA, Critical count, Resolution %, and MTTR', () => {
  const now = new Date('2026-01-01T12:00:00.000Z');
  const incidents = [
    {
      severity: 'Critical',
      status: 'Resolved',
      createdAt: new Date('2026-01-01T10:00:00.000Z'),
      acknowledgedAt: new Date('2026-01-01T10:10:00.000Z'),
      resolvedAt: new Date('2026-01-01T10:25:00.000Z'),
      slaDeadline: new Date('2026-01-01T10:30:00.000Z'),
    },
    {
      severity: 'High',
      status: 'Investigating',
      createdAt: new Date('2026-01-01T06:00:00.000Z'),
      acknowledgedAt: new Date('2026-01-01T06:20:00.000Z'),
      resolvedAt: null,
      slaDeadline: new Date('2026-01-01T08:00:00.000Z'), // breached relative to now
    },
  ];

  const analytics = computeAnalyticsFromIncidents(incidents, now);

  assert.equal(analytics.totalIncidents, 2);
  assert.equal(analytics.activeIncidents, 1);
  assert.equal(analytics.resolvedIncidents, 1);
  assert.equal(analytics.criticalIncidents, 1);
  assert.equal(analytics.slaBreaches, 1);
  assert.equal(analytics.resolutionPercentage, 50);
  assert.equal(analytics.mttaMinutes, 15);
  assert.equal(analytics.mttrMinutes, 25);
  assert.equal(analytics.bySeverity.Critical, 1);
  assert.equal(analytics.bySeverity.High, 1);
});

test('computeDailyTrends aggregates created, resolved, and breached counts per day', () => {
  const now = new Date('2026-01-05T12:00:00.000Z');
  const incidents = [
    {
      status: 'Resolved',
      createdAt: new Date('2026-01-04T08:00:00.000Z'),
      resolvedAt: new Date('2026-01-04T09:00:00.000Z'),
      slaDeadline: new Date('2026-01-04T08:30:00.000Z'), // resolved after deadline
    },
    {
      status: 'Open',
      createdAt: new Date('2026-01-05T08:00:00.000Z'),
      resolvedAt: null,
      slaDeadline: new Date('2026-01-05T16:00:00.000Z'),
    },
  ];

  const trends = computeDailyTrends(incidents, 3, now);
  assert.equal(trends.length, 3);
  assert.deepEqual(trends[1], { date: '2026-01-04', created: 1, resolved: 1, breached: 1 });
  assert.deepEqual(trends[2], { date: '2026-01-05', created: 1, resolved: 0, breached: 0 });
});

test('computeIncidentChanges rejects resolving an incident without resolutionNotes', () => {
  const incident = {
    title: 'API outage',
    description: '500 errors',
    affectedService: 'api-gateway',
    severity: 'Critical',
    status: 'Investigating',
    resolutionNotes: '',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  assert.throws(
    () => computeIncidentChanges(incident, { status: 'Resolved' }),
    /Resolution notes are required/
  );
});
