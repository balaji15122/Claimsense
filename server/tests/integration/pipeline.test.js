// [ClaimSense] Deps: jest, supertest, mongodb-memory-server, pdf-lib | Purpose: End-to-end test for upload -> analyze -> PDF download -> wipe.
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { PDFDocument } = require('pdf-lib');
const fs = require('fs/promises');
const path = require('path');

process.env.MOCK_AI = 'true';

const app = require('../../src/app');
const env = require('../../src/config/env');

let mongod;
let samplePdfBuffer;

const fsSync = require('fs');
const systemBinary = fsSync.existsSync('/opt/homebrew/bin/mongod') ? '/opt/homebrew/bin/mongod' : undefined;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create(
    systemBinary ? { binary: { systemBinary } } : undefined
  );
  await mongoose.connect(mongod.getUri());
  const pdf = await PDFDocument.create();
  pdf.addPage([400, 400]);
  samplePdfBuffer = Buffer.from(await pdf.save());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
  await fs.rm(path.resolve(env.UPLOAD_DIR), { recursive: true, force: true }).catch(() => {});
});

describe('Full Upload -> Analyze -> Report Integration (MOCK_AI)', () => {
  it('completes end-to-end claim gap analysis and downloads PDF report, then wipes user data', async () => {
    const agent = request.agent(app);

    await agent.post('/api/auth/register').send({
      name: 'Demo User',
      email: 'demo-pipeline@example.com',
      password: 'Password123!'
    });

    const caseRes = await agent.post('/api/cases').send({
      patientName: 'Rohan Sharma',
      insurer: 'Star Health',
      policyNumber: 'POL-555',
      claimNumber: 'CLM-777',
      hospital: 'Apollo Specialty',
      admissionDate: '2026-01-10',
      dischargeDate: '2026-01-14',
      currency: 'INR',
      consentGiven: true
    });
    expect(caseRes.status).toBe(201);
    const caseId = caseRes.body.case._id;

    // Upload bill, policy, and settlement PDFs
    for (const type of ['bill', 'policy', 'settlement']) {
      const up = await agent
        .post(`/api/cases/${caseId}/documents`)
        .field('type', type)
        .attach('files', samplePdfBuffer, `${type}.pdf`);
      expect(up.status).toBe(201);
    }

    // Reject invalid file bytes
    const badUp = await agent
      .post(`/api/cases/${caseId}/documents`)
      .field('type', 'bill')
      .attach('files', Buffer.from('not a real pdf or image'), 'fake.pdf');
    expect(badUp.status).toBe(400);

    // Trigger analysis
    const startRes = await agent.post(`/api/cases/${caseId}/analyze`);
    expect(startRes.status).toBe(202);

    // Poll until completed
    let status = 'queued';
    for (let i = 0; i < 30; i++) {
      const st = await agent.get(`/api/cases/${caseId}/status`);
      status = st.body.status;
      if (status === 'completed' || status === 'failed') break;
      await new Promise((r) => setTimeout(r, 150));
    }
    expect(status).toBe('completed');

    // Fetch analysis
    const analysisRes = await agent.get(`/api/cases/${caseId}/analysis`);
    expect(analysisRes.status).toBe(200);
    expect(analysisRes.body.analysis.totals.recoverableConservative).toBeGreaterThan(0);
    expect(analysisRes.body.analysis.lineItems.length).toBeGreaterThan(0);

    // Generate & download PDF report
    const repRes = await agent.post(`/api/cases/${caseId}/report`);
    expect(repRes.status).toBe(201);
    expect(repRes.body.downloadUrl).toContain('/report/download');

    const dlRes = await agent.get(repRes.body.downloadUrl);
    expect(dlRes.status).toBe(200);
    expect(dlRes.headers['content-type']).toContain('application/pdf');
    expect(dlRes.body.slice(0, 5).toString('ascii')).toBe('%PDF-');

    // Wipe all user data
    const wipeRes = await agent.delete('/api/me/data');
    expect(wipeRes.status).toBe(200);
    expect(wipeRes.body.ok).toBe(true);

    const casesAfter = await agent.get('/api/cases');
    expect(casesAfter.body.cases.length).toBe(0);
  });
});
