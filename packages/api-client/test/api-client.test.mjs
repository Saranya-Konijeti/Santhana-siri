import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiClient } from '../src/index.ts';
import { presentingComplaintHistorySchema } from '@santhana/validation';

const tokenStore = {
  async get() { return null; },
  async set() {},
  async clear() {},
};

test('document upload preserves multipart body without setting its content type', async () => {
  let capturedRequest;
  const client = new ApiClient({
    baseUrl: 'https://api.example.test/',
    refreshTokenStore: tokenStore,
    fetcher: async (url, init) => {
      capturedRequest = { url: String(url), init };
      return new Response(JSON.stringify({
        id: 'report-1',
        documentName: 'Lab report',
        category: 'LABORATORY',
        partnerSex: null,
        status: 'UPLOADED',
        uploadedAt: '2026-01-10T10:00:00.000Z',
      }), { status: 201 });
    },
  });
  const body = new FormData();
  body.append('file', new Blob(['report data']), 'report.pdf');

  const result = await client.uploadCounsellorDocument(
    'couple/1',
    {
      documentName: 'Lab report',
      category: 'LABORATORY',
      description: 'Baseline test',
      partnerScope: 'BOTH',
    },
    body,
  );

  assert.equal(result.id, 'report-1');
  assert.equal(capturedRequest.url, 'https://api.example.test/couples/couple%2F1/documents');
  assert.equal(capturedRequest.init.method, 'POST');
  assert.equal(capturedRequest.init.headers.has('content-type'), false);
  assert.equal(capturedRequest.init.body.get('documentName'), 'Lab report');
  assert.equal(capturedRequest.init.body.get('partnerScope'), 'BOTH');
  assert.equal(capturedRequest.init.body.get('file').name, 'report.pdf');
});

test('document upload validates metadata before making a request', async () => {
  let requestCount = 0;
  const client = new ApiClient({
    baseUrl: 'https://api.example.test',
    refreshTokenStore: tokenStore,
    fetcher: async () => {
      requestCount += 1;
      return new Response('{}');
    },
  });

  await assert.rejects(
    client.uploadCounsellorDocument(
      'couple-1',
      {
        documentName: '',
        category: 'LABORATORY',
        description: '',
        partnerScope: 'BOTH',
      },
      new FormData(),
    ),
  );
  assert.equal(requestCount, 0);
});

test('case-sheet saves send the shared section data and expected version', async () => {
  let capturedRequest;
  const client = new ApiClient({
    baseUrl: 'https://api.example.test',
    refreshTokenStore: tokenStore,
    fetcher: async (url, init) => {
      capturedRequest = { url: String(url), init };
      return new Response(JSON.stringify({
        section: 'presentingComplaint',
        id: 'version-1',
        versionNumber: 1,
        status: 'IN_PROGRESS',
        savedAt: '2026-01-10T10:00:00.000Z',
        changedByUserId: 'counsellor-1',
      }));
    },
  });
  const data = presentingComplaintHistorySchema.parse({
    presentingPrimaryReason: 'Trying to conceive',
  });

  const result = await client.saveCaseSheetHistory('couple-1', {
    section: 'presentingComplaint',
    expectedVersion: 0,
    data,
  });

  assert.equal(result.versionNumber, 1);
  assert.equal(capturedRequest.url, 'https://api.example.test/couples/couple-1/history');
  assert.equal(capturedRequest.init.method, 'PUT');
  assert.deepEqual(JSON.parse(capturedRequest.init.body), {
    section: 'presentingComplaint',
    expectedVersion: 0,
    data,
  });
});

test('doctor review queue uses the scoped review route and validates returned cases', async () => {
  let capturedRequest;
  const client = new ApiClient({
    baseUrl: 'https://api.example.test',
    refreshTokenStore: tokenStore,
    fetcher: async (url) => {
      capturedRequest = String(url);
      return new Response(JSON.stringify([{
        id: 'case-1',
        coupleId: 'SL-WG-2026-000001-M',
        status: 'IN_PROGRESS',
        updatedAt: '2026-01-10T10:00:00.000Z',
        phc: { code: 'PHC-1', name: 'Synthetic PHC' },
        caseSummary: { signedAt: null, medicalOfficerName: null },
      }]));
    },
  });

  const cases = await client.getDoctorReviewQueue();

  assert.equal(capturedRequest, 'https://api.example.test/case-sheet/review-queue');
  assert.equal(cases[0].coupleId, 'SL-WG-2026-000001-M');
});

test('counsellor monitoring accepts every supported person sex value', async () => {
  const client = new ApiClient({
    baseUrl: 'https://api.example.test',
    refreshTokenStore: tokenStore,
    fetcher: async () => new Response(JSON.stringify([{
      id: 'profile-1',
      counsellorId: 'COUNSELLOR-000001',
      designation: null,
      user: {
        id: 'user-1',
        username: 'synthetic.counsellor1',
        active: true,
        person: { name: 'Synthetic Counsellor', sex: 'UNKNOWN' },
      },
      phcAssignments: [],
      assignments: [],
    }])),
  });

  const counsellors = await client.getCounsellors();

  assert.equal(counsellors[0].user.person.sex, 'UNKNOWN');
});

test('doctor review submission sends the shared versioned review payload', async () => {
  let capturedRequest;
  const client = new ApiClient({
    baseUrl: 'https://api.example.test',
    refreshTokenStore: tokenStore,
    fetcher: async (url, init) => {
      capturedRequest = { url: String(url), init };
      return new Response(JSON.stringify({
        id: 'review-version-1',
        versionNumber: 1,
        savedAt: '2026-01-10T10:00:00.000Z',
      }));
    },
  });

  const result = await client.addDoctorReview('case/1', {
    expectedVersion: 0,
    action: 'ADD_NOTE',
    note: 'Synthetic review note',
    comparedVersionIds: [],
  });

  assert.equal(result.versionNumber, 1);
  assert.equal(capturedRequest.url, 'https://api.example.test/couples/case%2F1/case-sheet/review');
  assert.equal(capturedRequest.init.method, 'POST');
  assert.deepEqual(JSON.parse(capturedRequest.init.body), {
    expectedVersion: 0,
    action: 'ADD_NOTE',
    note: 'Synthetic review note',
    comparedVersionIds: [],
  });
});

test('investigation review sends the expected review version and investigation ID', async () => {
  let capturedRequest;
  const client = new ApiClient({
    baseUrl: 'https://api.example.test',
    refreshTokenStore: tokenStore,
    fetcher: async (url, init) => {
      capturedRequest = { url: String(url), init };
      return new Response(JSON.stringify({
        id: 'review-version-2',
        versionNumber: 2,
        savedAt: '2026-01-10T10:00:00.000Z',
      }));
    },
  });

  await client.reviewInvestigation('case-1', {
    expectedVersion: 1,
    investigationId: 'investigation-1',
    doctorReview: 'Synthetic test review',
  });

  assert.equal(
    capturedRequest.url,
    'https://api.example.test/couples/case-1/case-sheet/investigations/review',
  );
  assert.equal(capturedRequest.init.method, 'PUT');
  assert.deepEqual(JSON.parse(capturedRequest.init.body), {
    expectedVersion: 1,
    investigationId: 'investigation-1',
    doctorReview: 'Synthetic test review',
  });
});

test('document status changes validate partner release data before sending', async () => {
  let capturedRequest;
  const client = new ApiClient({
    baseUrl: 'https://api.example.test',
    refreshTokenStore: tokenStore,
    fetcher: async (url, init) => {
      capturedRequest = { url: String(url), init };
      return new Response(JSON.stringify({
        id: 'report-1',
        status: 'RELEASED_TO_PATIENT',
        archivedAt: null,
      }));
    },
  });

  const result = await client.updateDocumentStatus('report/1', {
    status: 'RELEASED_TO_PATIENT',
    notes: 'Reviewed synthetic document',
    releasedPartnerSexes: ['FEMALE'],
  });

  assert.equal(result.status, 'RELEASED_TO_PATIENT');
  assert.equal(capturedRequest.url, 'https://api.example.test/documents/report%2F1/status');
  assert.equal(capturedRequest.init.method, 'PUT');
  assert.deepEqual(JSON.parse(capturedRequest.init.body), {
    status: 'RELEASED_TO_PATIENT',
    notes: 'Reviewed synthetic document',
    releasedPartnerSexes: ['FEMALE'],
  });
});
