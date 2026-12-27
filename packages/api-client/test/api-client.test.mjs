import assert from "node:assert/strict";
import test from "node:test";
import { ApiClient } from "../src/index.ts";
import {
  clinicalAssessmentDetailsSchema,
  presentingComplaintHistorySchema,
} from "@santhana/validation";

const tokenStore = {
  async get() {
    return null;
  },
  async set() {},
  async clear() {},
};

test("document upload preserves multipart body without setting its content type", async () => {
  let capturedRequest;
  const client = new ApiClient({
    baseUrl: "https://api.example.test/",
    refreshTokenStore: tokenStore,
    fetcher: async (url, init) => {
      capturedRequest = { url: String(url), init };
      return new Response(
        JSON.stringify({
          id: "report-1",
          documentName: "Lab report",
          category: "LABORATORY",
          partnerSex: null,
          status: "UPLOADED",
          uploadedAt: "2026-01-10T10:00:00.000Z",
        }),
        { status: 201 },
      );
    },
  });
  const body = new FormData();
  body.append("file", new Blob(["report data"]), "report.pdf");

  const result = await client.uploadCounsellorDocument(
    "couple/1",
    {
      documentName: "Lab report",
      category: "LABORATORY",
      description: "Baseline test",
      partnerScope: "BOTH",
    },
    body,
  );

  assert.equal(result.id, "report-1");
  assert.equal(
    capturedRequest.url,
    "https://api.example.test/couples/couple%2F1/documents",
  );
  assert.equal(capturedRequest.init.method, "POST");
  assert.equal(capturedRequest.init.headers.has("content-type"), false);
  assert.equal(capturedRequest.init.body.get("documentName"), "Lab report");
  assert.equal(capturedRequest.init.body.get("partnerScope"), "BOTH");
  assert.equal(capturedRequest.init.body.get("file").name, "report.pdf");
});

test("document upload validates metadata before making a request", async () => {
  let requestCount = 0;
  const client = new ApiClient({
    baseUrl: "https://api.example.test",
    refreshTokenStore: tokenStore,
    fetcher: async () => {
      requestCount += 1;
      return new Response("{}");
    },
  });

  await assert.rejects(
    client.uploadCounsellorDocument(
      "couple-1",
      {
        documentName: "",
        category: "LABORATORY",
        description: "",
        partnerScope: "BOTH",
      },
      new FormData(),
    ),
  );
  assert.equal(requestCount, 0);
});

test("case-sheet saves send the shared section data and expected version", async () => {
  let capturedRequest;
  const client = new ApiClient({
    baseUrl: "https://api.example.test",
    refreshTokenStore: tokenStore,
    fetcher: async (url, init) => {
      capturedRequest = { url: String(url), init };
      return new Response(
        JSON.stringify({
          section: "presentingComplaint",
          id: "version-1",
          versionNumber: 1,
          status: "IN_PROGRESS",
          savedAt: "2026-01-10T10:00:00.000Z",
          changedByUserId: "counsellor-1",
        }),
      );
    },
  });

  test("couple registration returns one shared couple credential", async () => {
    const client = new ApiClient({
      baseUrl: "https://api.example.test",
      refreshTokenStore: tokenStore,
      fetcher: async () =>
        new Response(
          JSON.stringify({
            coupleId: "SL-WG-2026-000001-C",
            username: "SL-WG-2026-000001-C",
            temporaryPassword: "Temporary!2026",
          }),
        ),
    });

    const credentials = await client.registerCouple({
      femaleName: "Synthetic Female",
      femaleAge: 30,
      maleName: "Synthetic Male",
      maleAge: 32,
      contactNumber: "919000012345",
      phcId: "clq0phc000000000000000000",
      villageId: "clq0village00000000000000",
      registrationDate: "2026-01-10",
      address: "Synthetic address",
      femaleConsent: true,
      maleConsent: true,
      consentLanguage: "en",
    });

    assert.equal(credentials.username, credentials.coupleId);
    assert.equal(credentials.temporaryPassword, "Temporary!2026");
  });
  const data = presentingComplaintHistorySchema.parse({
    presentingPrimaryReason: "Trying to conceive",
  });

  const result = await client.saveCaseSheetHistory("couple-1", {
    section: "presentingComplaint",
    expectedVersion: 0,
    data,
  });

  assert.equal(result.versionNumber, 1);
  assert.equal(
    capturedRequest.url,
    "https://api.example.test/couples/couple-1/history",
  );
  assert.equal(capturedRequest.init.method, "PUT");
  assert.deepEqual(JSON.parse(capturedRequest.init.body), {
    section: "presentingComplaint",
    expectedVersion: 0,
    data,
  });
});

test("doctor review queue uses the scoped review route and validates returned cases", async () => {
  let capturedRequest;
  const client = new ApiClient({
    baseUrl: "https://api.example.test",
    refreshTokenStore: tokenStore,
    fetcher: async (url) => {
      capturedRequest = String(url);
      return new Response(
        JSON.stringify([
          {
            id: "case-1",
            coupleId: "SL-WG-2026-000001-M",
            status: "IN_PROGRESS",
            updatedAt: "2026-01-10T10:00:00.000Z",
            phc: { code: "PHC-1", name: "Synthetic PHC" },
            caseSummary: { signedAt: null, medicalOfficerName: null },
          },
        ]),
      );
    },
  });

  const cases = await client.getDoctorReviewQueue();

  assert.equal(
    capturedRequest,
    "https://api.example.test/case-sheet/review-queue",
  );
  assert.equal(cases[0].coupleId, "SL-WG-2026-000001-M");
});

test("clinical workspace preserves checklist details and multiple classifications", async () => {
  const details = clinicalAssessmentDetailsSchema.parse({
    clinicalNotes: "Synthetic clinical notes",
  });

  test("clinical section saves use the shared clinical route and expected version", async () => {
    let capturedRequest;
    const client = new ApiClient({
      baseUrl: "https://api.example.test",
      refreshTokenStore: tokenStore,
      fetcher: async (url, init) => {
        capturedRequest = { url: String(url), init };
        return new Response(
          JSON.stringify({
            id: "clinical-version-1",
            versionNumber: 1,
            savedAt: "2026-01-10T10:00:00.000Z",
            changedByUserId: "counsellor-1",
          }),
        );
      },
    });

    test("counsellor documents accept null release recipients", async () => {
      const client = new ApiClient({
        baseUrl: "https://api.example.test",
        refreshTokenStore: tokenStore,
        fetcher: async () =>
          new Response(
            JSON.stringify([
              {
                id: "report-1",
                documentName: "Synthetic report",
                category: "LABORATORY",
                description: null,
                partnerSex: null,
                originalFileName: "report.pdf",
                mimeType: "application/pdf",
                fileSizeBytes: 100,
                status: "UPLOADED",
                uploadedAt: "2026-01-10T10:00:00.000Z",
                uploadedByUserId: "counsellor-1",
                reviews: [
                  {
                    reviewStatus: "UPLOADED",
                    reviewNotes: null,
                    reviewerUserId: "counsellor-1",
                    createdAt: "2026-01-10T10:00:00.000Z",
                    releasedAt: null,
                    releasedToPartnerSex: null,
                  },
                ],
              },
            ]),
          ),
      });

      test("referral creation uses the shared referral route and payload", async () => {
        let capturedRequest;
        const client = new ApiClient({
          baseUrl: "https://api.example.test",
          refreshTokenStore: tokenStore,
          fetcher: async (url, init) => {
            capturedRequest = { url: String(url), init };
            return new Response(
              JSON.stringify({ id: "referral-1", referralId: "REF-1" }),
            );
          },
        });

        const result = await client.createReferral("case-1", {
          referralDate: "2026-01-10",
          referredTo: "Synthetic specialist",
          specialistType: "GYNAECOLOGIST",
          hospitalInstitution: "Synthetic hospital",
          reason: "Synthetic referral reason",
          priority: "AMBER",
          investigationsAttached: [],
          appointmentDate: null,
        });

        assert.equal(result.referralId, "REF-1");
        assert.equal(
          capturedRequest.url,
          "https://api.example.test/couples/case-1/care/referrals",
        );
        assert.equal(capturedRequest.init.method, "POST");
        assert.equal(JSON.parse(capturedRequest.init.body).priority, "AMBER");
      });

      const documents = await client.listCounsellorDocuments("case-1");
      assert.equal(documents[0].reviews[0].releasedToPartnerSex, null);
    });

    const result = await client.saveClinicalSection("case-1", {
      section: "preliminaryAssessment",
      expectedVersion: 0,
      data: {
        ovulatoryDysfunction: "SUSPECTED",
        findings: "Synthetic findings",
      },
    });

    assert.equal(result.versionNumber, 1);
    assert.equal(
      capturedRequest.url,
      "https://api.example.test/couples/case-1/case-sheet/clinical",
    );
    assert.equal(capturedRequest.init.method, "PUT");
    const body = JSON.parse(capturedRequest.init.body);
    assert.equal(body.section, "preliminaryAssessment");
    assert.equal(body.expectedVersion, 0);
    assert.equal(body.data.ovulatoryDysfunction, "SUSPECTED");
    assert.equal(body.data.findings, "Synthetic findings");
    assert.equal(body.data.pcos, "NOT_ASSESSED");
  });
  const client = new ApiClient({
    baseUrl: "https://api.example.test",
    refreshTokenStore: tokenStore,
    fetcher: async () =>
      new Response(
        JSON.stringify({
          coupleId: "case-1",
          examinations: [],
          investigations: [],
          assessmentDetails: {
            ...details,
            coupleId: "case-1",
            id: "details-1",
          },
          preliminaryAssessment: null,
          classification: {
            classification: "COMBINED",
            classifications: ["COMBINED", "FEMALE_FACTOR"],
          },
          managementPlan: [],
          caseSummary: null,
          sectionVersions: {},
          versions: [],
        }),
      ),
  });

  const workspace = await client.getClinicalWorkspace("case-1");

  assert.equal(
    workspace.assessmentDetails.clinicalNotes,
    "Synthetic clinical notes",
  );
  assert.equal(workspace.assessmentDetails.investigationChecklist.length, 9);
  assert.deepEqual(workspace.classification.classifications, [
    "COMBINED",
    "FEMALE_FACTOR",
  ]);
});

test("counsellor monitoring accepts every supported person sex value", async () => {
  const client = new ApiClient({
    baseUrl: "https://api.example.test",
    refreshTokenStore: tokenStore,
    fetcher: async () =>
      new Response(
        JSON.stringify([
          {
            id: "profile-1",
            counsellorId: "COUNSELLOR-000001",
            designation: null,
            user: {
              id: "user-1",
              username: "synthetic.counsellor1",
              active: true,
              person: { name: "Synthetic Counsellor", sex: "UNKNOWN" },
            },
            phcAssignments: [],
            assignments: [],
          },
        ]),
      ),
  });

  const counsellors = await client.getCounsellors();

  assert.equal(counsellors[0].user.person.sex, "UNKNOWN");
});

test("doctor review submission sends the shared versioned review payload", async () => {
  let capturedRequest;
  const client = new ApiClient({
    baseUrl: "https://api.example.test",
    refreshTokenStore: tokenStore,
    fetcher: async (url, init) => {
      capturedRequest = { url: String(url), init };
      return new Response(
        JSON.stringify({
          id: "review-version-1",
          versionNumber: 1,
          savedAt: "2026-01-10T10:00:00.000Z",
        }),
      );
    },
  });

  const result = await client.addDoctorReview("case/1", {
    expectedVersion: 0,
    action: "ADD_NOTE",
    note: "Synthetic review note",
    comparedVersionIds: [],
  });

  assert.equal(result.versionNumber, 1);
  assert.equal(
    capturedRequest.url,
    "https://api.example.test/couples/case%2F1/case-sheet/review",
  );
  assert.equal(capturedRequest.init.method, "POST");
  assert.deepEqual(JSON.parse(capturedRequest.init.body), {
    expectedVersion: 0,
    action: "ADD_NOTE",
    note: "Synthetic review note",
    comparedVersionIds: [],
  });
});

test("investigation review sends the expected review version and investigation ID", async () => {
  let capturedRequest;
  const client = new ApiClient({
    baseUrl: "https://api.example.test",
    refreshTokenStore: tokenStore,
    fetcher: async (url, init) => {
      capturedRequest = { url: String(url), init };
      return new Response(
        JSON.stringify({
          id: "review-version-2",
          versionNumber: 2,
          savedAt: "2026-01-10T10:00:00.000Z",
        }),
      );
    },
  });

  await client.reviewInvestigation("case-1", {
    expectedVersion: 1,
    investigationId: "investigation-1",
    doctorReview: "Synthetic test review",
  });

  assert.equal(
    capturedRequest.url,
    "https://api.example.test/couples/case-1/case-sheet/investigations/review",
  );
  assert.equal(capturedRequest.init.method, "PUT");
  assert.deepEqual(JSON.parse(capturedRequest.init.body), {
    expectedVersion: 1,
    investigationId: "investigation-1",
    doctorReview: "Synthetic test review",
  });
});

test("document status changes validate partner release data before sending", async () => {
  let capturedRequest;
  const client = new ApiClient({
    baseUrl: "https://api.example.test",
    refreshTokenStore: tokenStore,
    fetcher: async (url, init) => {
      capturedRequest = { url: String(url), init };
      return new Response(
        JSON.stringify({
          id: "report-1",
          status: "RELEASED_TO_PATIENT",
          archivedAt: null,
        }),
      );
    },
  });

  const result = await client.updateDocumentStatus("report/1", {
    status: "RELEASED_TO_PATIENT",
    notes: "Reviewed synthetic document",
    releasedPartnerSexes: ["FEMALE"],
  });

  assert.equal(result.status, "RELEASED_TO_PATIENT");
  assert.equal(
    capturedRequest.url,
    "https://api.example.test/documents/report%2F1/status",
  );
  assert.equal(capturedRequest.init.method, "PUT");
  assert.deepEqual(JSON.parse(capturedRequest.init.body), {
    status: "RELEASED_TO_PATIENT",
    notes: "Reviewed synthetic document",
    releasedPartnerSexes: ["FEMALE"],
  });
});
