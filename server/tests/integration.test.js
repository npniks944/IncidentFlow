import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import Incident from '../models/Incident.js';
import Engineer from '../models/Engineer.js';
import Counter from '../models/Counter.js';

describe('IncidentFlow REST API Integration Tests (Supertest)', () => {
  let seq;
  let storedIncidents;
  let storedEngineers;

  const wrapDoc = (doc) => ({
    ...doc,
    populate: vi.fn(async () => doc),
    toJSON() {
      return { ...doc };
    },
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    seq = 1000;
    const engId = new mongoose.Types.ObjectId();
    storedEngineers = [
      {
        _id: engId,
        name: 'Aarav Mehta',
        email: 'aarav@incidentflow.io',
        department: 'Platform',
        role: 'SRE',
        activeStatus: true,
        deleted: false,
      },
    ];
    storedIncidents = [];

    vi.spyOn(Counter, 'findOneAndUpdate').mockImplementation(async () => {
      seq += 1;
      return { _id: 'incidentId', seq };
    });

    vi.spyOn(Engineer, 'findOne').mockImplementation((query) => ({
      lean: async () =>
        storedEngineers.find(
          (e) =>
            (!query._id || e._id.toString() === query._id.toString()) &&
            e.activeStatus === true &&
            !e.deleted
        ) || null,
    }));

    vi.spyOn(Incident, 'create').mockImplementation(async (payload) => {
      const created = {
        _id: new mongoose.Types.ObjectId(),
        ...payload,
        createdAt: new Date(),
        updatedAt: new Date(),
        acknowledgedAt: null,
        resolvedAt: null,
        resolutionNotes: '',
        deleted: false,
      };
      storedIncidents.push(created);
      return wrapDoc(created);
    });

    vi.spyOn(Incident, 'findOne').mockImplementation(async (query) => {
      const found = storedIncidents.find(
        (inc) =>
          !inc.deleted &&
          ((query._id && inc._id.toString() === query._id.toString()) ||
            (query.incidentId && inc.incidentId === query.incidentId))
      );
      return found ? wrapDoc(found) : null;
    });

    vi.spyOn(Incident, 'findOneAndUpdate').mockImplementation(async (filter, update) => {
      const found = storedIncidents.find(
        (inc) =>
          !inc.deleted &&
          inc._id.toString() === filter._id.toString() &&
          (filter.versionNumber === undefined || inc.versionNumber === filter.versionNumber)
      );
      if (!found) return null;

      if (update.$set) Object.assign(found, update.$set);
      if (update.$inc?.versionNumber) found.versionNumber += update.$inc.versionNumber;
      if (update.$push?.activityTimeline?.$each) {
        found.activityTimeline.push(...update.$push.activityTimeline.$each);
      }
      found.updatedAt = new Date();
      return wrapDoc(found);
    });

    vi.spyOn(Incident, 'find').mockImplementation(() => ({
      populate: () => ({
        sort: () => ({
          skip: () => ({
            limit: () => ({
              lean: async () => storedIncidents.filter((i) => !i.deleted),
            }),
          }),
        }),
      }),
      select: () => ({
        lean: async () => storedIncidents.filter((i) => !i.deleted),
      }),
    }));

    vi.spyOn(Incident, 'countDocuments').mockImplementation(
      async () => storedIncidents.filter((i) => !i.deleted).length
    );
  });

  it('GET /api/health returns 200 OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('rejects invalid incident creation with 400', async () => {
    const res = await request(app).post('/api/incidents').send({ title: '' });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('creates, retrieves, assigns, transitions lifecycle, and resolves an incident', async () => {
    // 1. Create incident
    const createRes = await request(app).post('/api/incidents').send({
      title: 'Payment gateway 502 spike',
      description: 'EU-West checkout failing',
      affectedService: 'payment-gateway',
      severity: 'Critical',
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.incidentId).toBe('INC-1001');
    expect(createRes.body.status).toBe('Open');
    expect(createRes.body.versionNumber).toBe(1);

    // 2. Retrieve incidents
    const listRes = await request(app).get('/api/incidents');
    expect(listRes.status).toBe(200);
    expect(listRes.body.items).toHaveLength(1);
    expect(listRes.body.pagination.total).toBe(1);

    // 3. Assign engineer
    const assignRes = await request(app)
      .patch('/api/incidents/INC-1001/assign')
      .send({
        assignedEngineer: storedEngineers[0]._id.toString(),
        versionNumber: 1,
      });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.versionNumber).toBe(2);

    // 4. Reject invalid transition Open -> Resolved
    const badTransition = await request(app)
      .patch('/api/incidents/INC-1001/status')
      .send({ status: 'Resolved', resolutionNotes: 'Skipped', versionNumber: 2 });
    expect(badTransition.status).toBe(400);

    // 5. Reject conflicting update with stale versionNumber
    const conflictRes = await request(app)
      .patch('/api/incidents/INC-1001/status')
      .send({ status: 'Acknowledged', versionNumber: 1 });
    expect(conflictRes.status).toBe(409);

    // 6. Valid transitions: Open -> Acknowledged -> Investigating -> Resolved
    const ackRes = await request(app)
      .patch('/api/incidents/INC-1001/status')
      .send({ status: 'Acknowledged', versionNumber: 2 });
    expect(ackRes.status).toBe(200);
    expect(ackRes.body.status).toBe('Acknowledged');

    const invRes = await request(app)
      .patch('/api/incidents/INC-1001/status')
      .send({ status: 'Investigating', versionNumber: 3 });
    expect(invRes.status).toBe(200);

    // 7. Reject Resolved without resolutionNotes
    const noNotesRes = await request(app)
      .patch('/api/incidents/INC-1001/status')
      .send({ status: 'Resolved', versionNumber: 4 });
    expect(noNotesRes.status).toBe(400);

    // 8. Resolve with resolutionNotes
    const resolvedRes = await request(app)
      .patch('/api/incidents/INC-1001/status')
      .send({
        status: 'Resolved',
        resolutionNotes: 'Rolled back bad gateway config.',
        versionNumber: 4,
      });
    expect(resolvedRes.status).toBe(200);
    expect(resolvedRes.body.status).toBe('Resolved');
    expect(resolvedRes.body.versionNumber).toBe(5);

    // 9. Verify analytics overview reflects resolved incident
    const analyticsRes = await request(app).get('/api/analytics/overview');
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.totalIncidents).toBe(1);
    expect(analyticsRes.body.resolvedIncidents).toBe(1);
  });
});
