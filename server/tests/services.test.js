import { describe, it, expect } from 'vitest';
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

const createMockRes = () => ({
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
});

describe('Validators & Business Logic Unit Tests', () => {
  it('rejects missing required fields in validateCreateIncident', () => {
    const req = { body: { title: '' } };
    const res = createMockRes();
    let nextCalled = false;

    validateCreateIncident(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(false);
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('rejects missing versionNumber and invalid severity/status in validateUpdateIncident', () => {
    const req = { body: { severity: 'SEV99', status: 'Unknown' } };
    const res = createMockRes();
    let nextCalled = false;

    validateUpdateIncident(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(false);
    expect(res.statusCode).toBe(400);
    expect(res.body.errors).toHaveLength(3);
  });

  it('enforces required fields in validateStatusUpdate and validateAssignEngineer', () => {
    const statusRes = createMockRes();
    validateStatusUpdate({ body: { status: 'Invalid' } }, statusRes, () => {});
    expect(statusRes.statusCode).toBe(400);

    const assignRes = createMockRes();
    validateAssignEngineer({ body: {} }, assignRes, () => {});
    expect(assignRes.statusCode).toBe(400);
  });

  it('passes validateCreateEngineer with valid payload', () => {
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

    expect(nextCalled).toBe(true);
    expect(res.statusCode).toBe(200);
  });

  it('enforces Open -> Acknowledged -> Investigating -> Resolved lifecycle', () => {
    expect(isValidTransition('Open', 'Acknowledged')).toBe(true);
    expect(isValidTransition('Acknowledged', 'Investigating')).toBe(true);
    expect(isValidTransition('Investigating', 'Resolved')).toBe(true);

    expect(isValidTransition('Open', 'Resolved')).toBe(false);
    expect(isValidTransition('Open', 'Investigating')).toBe(false);
    expect(isValidTransition('Resolved', 'Open')).toBe(false);
  });

  it('calculates SLA breaches, Critical count, Resolution %, and MTTR accurately', () => {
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
        slaDeadline: new Date('2026-01-01T08:00:00.000Z'),
      },
    ];

    const analytics = computeAnalyticsFromIncidents(incidents, now);

    expect(analytics.totalIncidents).toBe(2);
    expect(analytics.activeIncidents).toBe(1);
    expect(analytics.resolvedIncidents).toBe(1);
    expect(analytics.criticalIncidents).toBe(1);
    expect(analytics.slaBreaches).toBe(1);
    expect(analytics.resolutionPercentage).toBe(50);
    expect(analytics.mttaMinutes).toBe(15);
    expect(analytics.mttrMinutes).toBe(25);
  });

  it('aggregates daily trends for created, resolved, and breached incidents', () => {
    const now = new Date('2026-01-05T12:00:00.000Z');
    const incidents = [
      {
        status: 'Resolved',
        createdAt: new Date('2026-01-04T08:00:00.000Z'),
        resolvedAt: new Date('2026-01-04T09:00:00.000Z'),
        slaDeadline: new Date('2026-01-04T08:30:00.000Z'),
      },
      {
        status: 'Open',
        createdAt: new Date('2026-01-05T08:00:00.000Z'),
        resolvedAt: null,
        slaDeadline: new Date('2026-01-05T16:00:00.000Z'),
      },
    ];

    const trends = computeDailyTrends(incidents, 3, now);
    expect(trends).toHaveLength(3);
    expect(trends[1]).toEqual({ date: '2026-01-04', created: 1, resolved: 1, breached: 1 });
    expect(trends[2]).toEqual({ date: '2026-01-05', created: 1, resolved: 0, breached: 0 });
  });

  it('rejects resolving an incident without resolutionNotes', () => {
    const incident = {
      title: 'API outage',
      description: '500 errors',
      affectedService: 'api-gateway',
      severity: 'Critical',
      status: 'Investigating',
      resolutionNotes: '',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    };

    expect(() => computeIncidentChanges(incident, { status: 'Resolved' })).toThrow(
      /Resolution notes are required/
    );
  });
});
