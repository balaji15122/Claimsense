// [ClaimSense] Deps: jest, supertest, mongodb-memory-server | Purpose: Integration tests for registration, login, Case CRUD, and anti-IDOR.
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');

let mongod;

const fs = require('fs');
const systemBinary = fs.existsSync('/opt/homebrew/bin/mongod') ? '/opt/homebrew/bin/mongod' : undefined;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create(
    systemBinary ? { binary: { systemBinary } } : undefined
  );
  await mongoose.connect(mongod.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('Auth & Case CRUD (Milestone A)', () => {
  it('registers, logs in, creates/reads/updates/deletes a case, and prevents IDOR', async () => {
    const agentA = request.agent(app);
    const agentB = request.agent(app);

    // Register user A
    const regA = await agentA.post('/api/auth/register').send({
      name: 'Alice Patient',
      email: 'alice@example.com',
      password: 'Password123!'
    });
    expect(regA.status).toBe(201);
    expect(regA.body.user.email).toBe('alice@example.com');

    // Register user B
    const regB = await agentB.post('/api/auth/register').send({
      name: 'Bob User',
      email: 'bob@example.com',
      password: 'Password123!'
    });
    expect(regB.status).toBe(201);

    // Create case as A
    const createRes = await agentA.post('/api/cases').send({
      patientName: 'Alice Patient',
      insurer: 'Star Health',
      policyNumber: 'POL-12345',
      claimNumber: 'CLM-99999',
      hospital: 'Apollo Hospital',
      admissionDate: '2026-01-10',
      dischargeDate: '2026-01-14',
      currency: 'INR',
      consentGiven: true
    });
    expect(createRes.status).toBe(201);
    const caseId = createRes.body.case._id;
    expect(createRes.body.case.caseCode).toMatch(/^CS-/);

    // Anti-IDOR: User B cannot read or delete User A's case
    const idorGet = await agentB.get(`/api/cases/${caseId}`);
    expect(idorGet.status).toBe(404);

    // User A can list & update
    const listRes = await agentA.get('/api/cases');
    expect(listRes.status).toBe(200);
    expect(listRes.body.cases.length).toBe(1);

    const patchRes = await agentA.patch(`/api/cases/${caseId}`).send({
      hospital: 'Apollo Specialty Hospital'
    });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.case.hospital).toBe('Apollo Specialty Hospital');

    // User A can delete
    const delRes = await agentA.delete(`/api/cases/${caseId}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.ok).toBe(true);
  });
});
