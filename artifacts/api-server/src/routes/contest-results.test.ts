import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { after, before, test } from "node:test";
import cookieParser from "cookie-parser";
import express, { type Express, type Request } from "express";
import { ReplitConnectors } from "@replit/connectors-sdk";
import { CoreReviewResponseSchema } from "@workspace/api-zod";
import contestResultsRouter from "./contest-results";
import resendWebhookRouter from "./resend-webhook";
import studioRouter from "./studio";
import {
  getContestResultHistoryForTest,
  getContestResultRowsForTest,
  getUnexpectedPoolCallsForTest,
  resetContestResultRows,
  resetStudioLoginAttempts,
  setStudioLoginAttempt,
} from "./contest-results-test-db";

const SESSION_SECRET = "contest-results-test-session-secret";
const ADMIN_PASSWORD = "contest-results-test-owner-password";
const app = express();
let server: ReturnType<typeof app.listen>;
let baseUrl: string;
let publicApiApp: Express;
let publicApiServer: ReturnType<Express["listen"]>;
let publicApiBaseUrl: string;
let observedClientIp = "";

test("public accounts cannot read promoter identity, earnings or owner queues", async () => {
  for (const path of ["/api/promoters/me", "/api/promoters/dashboard", "/api/owner/promoters"]) {
    const response = await fetch(`${publicApiBaseUrl}${path}`);
    assert.equal(response.status, 401, path);
  }
});

function ownerCookie(): string {
  const payload = Buffer.from(JSON.stringify({
    role: "owner",
    exp: Date.now() + 60_000,
  })).toString("base64url");
  const signature = createHmac("sha256", `${SESSION_SECRET}:${ADMIN_PASSWORD}`)
    .update(payload)
    .digest("base64url");
  return `reel_studio_owner=${payload}.${signature}`;
}

before(async () => {
  process.env.SESSION_SECRET = SESSION_SECRET;
  process.env.REEL_STUDIO_ADMIN_PASSWORD = ADMIN_PASSWORD;
  app.set("trust proxy", true);

  const originalNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  ({ default: publicApiApp } = await import("../app"));
  if (originalNodeEnv === undefined) {
    delete process.env.NODE_ENV;
  } else {
    process.env.NODE_ENV = originalNodeEnv;
  }

  app.use("/webhooks/resend", express.raw({ type: "application/json", limit: "64kb" }));
  app.use(express.json());
  app.use(cookieParser());
  app.use((req: Request, _res, next) => {
    observedClientIp = req.ip ?? "unknown";
    Object.defineProperty(req, "log", {
      value: { info: () => undefined, warn: () => undefined },
    });
    next();
  });
  app.use(contestResultsRouter);
  app.use(studioRouter);
  app.use(resendWebhookRouter);

  server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert(address && typeof address !== "string");
  baseUrl = `http://127.0.0.1:${address.port}`;

  publicApiServer = publicApiApp.listen(0);
  await new Promise<void>((resolve) => publicApiServer.once("listening", resolve));
  const publicApiAddress = publicApiServer.address();
  assert(publicApiAddress && typeof publicApiAddress !== "string");
  publicApiBaseUrl = `http://127.0.0.1:${publicApiAddress.port}`;
});

after(async () => {
  await Promise.all([
    new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
      server.closeAllConnections();
    }),
    new Promise<void>((resolve, reject) => {
      publicApiServer.close((error) => error ? reject(error) : resolve());
      publicApiServer.closeAllConnections();
    }),
  ]);
});

async function request(path: string, init: RequestInit = {}, authenticated = false): Promise<Response> {
  const headers = new Headers(init.headers);
  if (authenticated) headers.set("Cookie", ownerCookie());
  if (init.body) headers.set("Content-Type", "application/json");
  return fetch(`${baseUrl}${path}`, { ...init, headers });
}

async function login(password: string): Promise<Response> {
  return request("/studio/session", {
    method: "POST",
    headers: { "X-Forwarded-For": "127.0.0.1" },
    body: JSON.stringify({ password }),
  });
}

function createBody(winnerVotes = 10, runnerUpVotes = 5) {
  return {
    eventTitle: "Test event",
    division: "Open",
    winnerName: "Winner",
    winnerHandle: "@winner",
    runnerUpName: "Runner-up",
    winnerVotes,
    runnerUpVotes,
    base44Summary: "Verified in the original contest app.",
    viralReelSummary: "Verified in Viral Reel.",
  };
}

async function clear(id = 1, clearanceNote = "  Reviewed against both contest apps.  "): Promise<Response> {
  return request(`/studio/contest-results/${id}/clear`, {
    method: "POST",
    body: JSON.stringify({ confirm: true, clearanceNote }),
  }, true);
}

function correctionBody(overrides: Record<string, unknown> = {}) {
  return {
    ...createBody(18, 7),
    eventTitle: "Corrected event",
    winnerName: "Corrected winner",
    confirm: true,
    correctionReason: "  Verified the final bracket against both contest apps.  ",
    ...overrides,
  };
}

test("unauthenticated requests cannot list, create, clear, or email contest results", async () => {
  resetContestResultRows();
  const list = await request("/studio/contest-results");
  const create = await request("/studio/contest-results", {
    method: "POST",
    body: JSON.stringify(createBody()),
  });
  const clearResult = await request("/studio/contest-results/1/clear", {
    method: "POST",
    body: JSON.stringify({ confirm: true, clearanceNote: "Not authorized" }),
  });
  const updateResult = await request("/studio/contest-results/1", {
    method: "PATCH",
    body: JSON.stringify(createBody()),
  });
  const emailResult = await request("/studio/contest-results/1/email", {
    method: "POST",
    body: JSON.stringify({ confirm: true }),
  });
  const correctResult = await request("/studio/contest-results/1/correct", {
    method: "POST",
    body: JSON.stringify(correctionBody()),
  });
  const updateEmailDestination = await request("/studio/contest-results/email-destination", {
    method: "PUT",
    body: JSON.stringify({ emailRecipient: "private-results@example.test" }),
  });

  assert.deepEqual([list.status, create.status, updateResult.status, clearResult.status, emailResult.status, correctResult.status, updateEmailDestination.status], [401, 401, 401, 401, 401, 401, 401]);
  assert.doesNotMatch(await updateEmailDestination.text(), /private-results@example\.test/);
  const results = await request("/studio/contest-results", {}, true);
  assert.deepEqual((await results.json() as { results: unknown[] }).results, []);
});

test("disabled still-card routes do not reach the test database pool", async () => {
  const previous=process.env.SIGDUEL_STILL_VOTING_ENABLED;
  delete process.env.SIGDUEL_STILL_VOTING_ENABLED;
  const before=getUnexpectedPoolCallsForTest();
  try {
    const response=await fetch(`${publicApiBaseUrl}/api/still-cards`);
    assert.equal(response.status,503);
    assert.equal(getUnexpectedPoolCallsForTest(),before);
  } finally {
    if(previous===undefined)delete process.env.SIGDUEL_STILL_VOTING_ENABLED;
    else process.env.SIGDUEL_STILL_VOTING_ENABLED=previous;
  }
});

test("full application CORE trial requires live owner-cookie signature and explicit review flag; rejects writes", async () => {
  const previous=process.env.SIGDUEL_CORE_TRIAL_ENABLED;
  const path=publicApiBaseUrl+"/api/studio/core-review";
  const query="?mode=recreation&occluded=none&catalogVersion=synthetic-v1";
  const goodCookie=ownerCookie();
  const signedCookie=(role:string,exp:number)=>{
    const payload=Buffer.from(JSON.stringify({role,exp})).toString("base64url");
    const signature=createHmac("sha256",SESSION_SECRET+":"+ADMIN_PASSWORD).update(payload).digest("base64url");
    return "reel_studio_owner="+payload+"."+signature;
  };
  const fetchTrial=(suffix=query,cookie?:string,method="GET")=>fetch(path+suffix,{method,headers:cookie?{cookie}:{}});
  const dbBefore=getUnexpectedPoolCallsForTest();
  try{
    delete process.env.SIGDUEL_CORE_TRIAL_ENABLED;
    const denied=await fetchTrial();assert.equal(denied.status,401);assert.equal(denied.headers.get("cache-control"),"no-store");
    const disabled=await fetchTrial(query,goodCookie);assert.equal(disabled.status,503);assert.equal(disabled.headers.get("cache-control"),"no-store");
    process.env.SIGDUEL_CORE_TRIAL_ENABLED="true";
    for(const cookie of [
      undefined,
      goodCookie.slice(0,goodCookie.indexOf(".")+1)+"invalid-signature",
      signedCookie("owner",Date.now()-60000),
      signedCookie("visitor",Date.now()+60000),
    ]){
      assert.equal((await fetchTrial(query,cookie)).status,401);
    }
    for(const suffix of ["?mode=bad",query+"&participantId=not-allowed",query+"&mode=original"]){
      const response=await fetchTrial(suffix,goodCookie);assert.equal(response.status,400);assert.equal(response.headers.get("cache-control"),"no-store");
    }
    const valid=await fetchTrial(query,goodCookie);assert.equal(valid.status,200);assert.equal(valid.headers.get("cache-control"),"no-store");
    assert.match(valid.headers.get("vary")??"",/Cookie/i);
    const data=CoreReviewResponseSchema.parse(await valid.json());assert.equal(data.trialOnly,true);assert.equal(data.officialResultId,null);assert.equal(data.evidence.length,2);
    const original=await fetchTrial("?mode=original&occluded=B&catalogVersion=synthetic-v1",goodCookie);assert.equal(original.status,200);
    const originalRaw:unknown=await original.json();const originalData=CoreReviewResponseSchema.parse(originalRaw);assert.deepEqual(originalRaw,originalData);assert.equal(originalData.reference,null);const declared=originalData.evidence[0];assert.ok(declared?.status==="original-declaration");assert.equal("meanDeviationDegrees" in declared,false);assert.equal(originalData.evidence[1]?.status,"unavailable");
    for(const method of ["POST","PUT","PATCH","DELETE"])assert.equal((await fetchTrial(query,goodCookie,method)).status,404,method);
    assert.equal(getUnexpectedPoolCallsForTest(),dbBefore);
  }finally{
    if(previous===undefined)delete process.env.SIGDUEL_CORE_TRIAL_ENABLED;
    else process.env.SIGDUEL_CORE_TRIAL_ENABLED=previous;
  }
});

test("anonymous visitors cannot read studio settings, reel history, or reel video", async () => {
  const paths = [
    "/api/studio/settings",
    "/api/studio/reels",
    "/api/studio/reels/1/video",
  ];
  for (const path of paths) {
    const response = await fetch(`${publicApiBaseUrl}${path}`);
    assert.equal(response.status, 401, path);
    assert.match(response.headers.get("cache-control") ?? "", /private, no-store/);
  }
});

test("authenticated team members can read private reel history", async () => {
  const response = await fetch(`${publicApiBaseUrl}/api/studio/reels`, {
    headers: { cookie: ownerCookie() },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { reels: [], firstTestPassed: false });
});

test("owner login throttling persists failures, expires the window, and clears after success", async () => {
  resetStudioLoginAttempts();
  const simultaneousAttempts = await Promise.all(
    Array.from({ length: 8 }, () => login("incorrect-password")),
  );
  assert.deepEqual(
    simultaneousAttempts.map((response) => response.status).sort((left, right) => left - right),
    [401, 401, 401, 401, 401, 429, 429, 429],
  );

  resetStudioLoginAttempts();
  setStudioLoginAttempt(observedClientIp, 5, new Date(Date.now() - 1));
  const expired = await login("incorrect-password");
  assert.equal(expired.status, 401);
  assert.equal((await login(ADMIN_PASSWORD)).status, 200);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal((await login("incorrect-password")).status, 401);
  }
  assert.equal((await login(ADMIN_PASSWORD)).status, 429);
});

test("only the authenticated owner receives the configured email destination", async () => {
  resetContestResultRows();
  process.env.CONTEST_RESULTS_EMAIL_TO = "results@example.test";
  process.env.CONTEST_RESULTS_EMAIL_FROM = "contest@example.test";
  process.env.CONTEST_RESULTS_OWNER_EMAIL = "owner@example.test";
  try {
    const unauthorized = await request("/studio/contest-results");
    assert.equal(unauthorized.status, 401);
    assert.doesNotMatch(JSON.stringify(await unauthorized.json()), /results@example\.test/);

    const response = await request("/studio/contest-results", {}, true);
    const body = await response.json() as {
      emailRecipient: string | null;
      emailSenderConfigured: boolean;
      ownerNotificationConfigured: boolean;
      results: unknown[];
    };
    assert.equal(body.emailRecipient, "results@example.test");
    assert.equal(body.emailSenderConfigured, true);
    assert.equal(body.ownerNotificationConfigured, true);
    assert.deepEqual(body.results, []);
  } finally {
    delete process.env.CONTEST_RESULTS_EMAIL_TO;
    delete process.env.CONTEST_RESULTS_EMAIL_FROM;
    delete process.env.CONTEST_RESULTS_OWNER_EMAIL;
  }
});

test("owners can save a validated recipient that is used by result emails and stays private", async () => {
  const originalRecipient = process.env.CONTEST_RESULTS_EMAIL_TO;
  const originalSender = process.env.CONTEST_RESULTS_EMAIL_FROM;
  resetContestResultRows([{
    status: "cleared",
    clearanceNote: "Verified against both apps.",
    clearedAt: new Date("2026-10-02T12:00:00.000Z"),
  }]);
  process.env.CONTEST_RESULTS_EMAIL_TO = "old-results@example.test";
  process.env.CONTEST_RESULTS_EMAIL_FROM = "contest@example.test";
  const originalProxy = ReplitConnectors.prototype.proxy;
  let sentRecipient: string | undefined;
  ReplitConnectors.prototype.proxy = async function (_connectorName, _path, options) {
    sentRecipient = (options?.body as { to?: string } | undefined)?.to;
    return new Response(JSON.stringify({ id: "email_corrected_recipient" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    const invalid = await request("/studio/contest-results/email-destination", {
      method: "PUT",
      body: JSON.stringify({ emailRecipient: "not-an-email" }),
    }, true);
    assert.equal(invalid.status, 400);

    const update = await request("/studio/contest-results/email-destination", {
      method: "PUT",
      body: JSON.stringify({ emailRecipient: "  corrected-results@example.test  " }),
    }, true);
    assert.equal(update.status, 200);
    assert.deepEqual(await update.json(), {
      emailRecipient: "corrected-results@example.test",
      emailSenderConfigured: true,
    });

    const listed = await request("/studio/contest-results", {}, true);
    assert.equal((await listed.json() as { emailRecipient: string }).emailRecipient, "corrected-results@example.test");

    const publicResponse = await fetch(`${publicApiBaseUrl}/api/studio/contest-results`);
    assert.equal(publicResponse.status, 401);
    assert.doesNotMatch(await publicResponse.text(), /corrected-results@example\.test/);

    const sent = await request("/studio/contest-results/1/email", {
      method: "POST",
      body: JSON.stringify({ confirm: true }),
    }, true);
    assert.equal(sent.status, 200);
    assert.equal(sentRecipient, "corrected-results@example.test");
  } finally {
    ReplitConnectors.prototype.proxy = originalProxy;
    if (originalRecipient === undefined) delete process.env.CONTEST_RESULTS_EMAIL_TO;
    else process.env.CONTEST_RESULTS_EMAIL_TO = originalRecipient;
    if (originalSender === undefined) delete process.env.CONTEST_RESULTS_EMAIL_FROM;
    else process.env.CONTEST_RESULTS_EMAIL_FROM = originalSender;
    resetContestResultRows();
  }
});

test("a tied or trailing vote count cannot be cleared", async () => {
  for (const [winnerVotes, runnerUpVotes] of [[5, 5], [4, 5]]) {
    resetContestResultRows([{ winnerVotes, runnerUpVotes }]);
    const response = await clear();
    assert.equal(response.status, 409);
    assert.match((await response.json() as { error: string }).error, /tied or trailing/);
  }
});

test("invalid clearance requests leave the result in draft", async () => {
  const invalidRequests: Array<{ path: string; body: Record<string, unknown> }> = [
    { path: "/studio/contest-results/not-an-id/clear", body: { confirm: true, clearanceNote: "Reviewed." } },
    { path: "/studio/contest-results/1.5/clear", body: { confirm: true, clearanceNote: "Reviewed." } },
    { path: "/studio/contest-results/1/clear", body: { clearanceNote: "Reviewed." } },
    { path: "/studio/contest-results/1/clear", body: { confirm: true, clearanceNote: "" } },
    { path: "/studio/contest-results/1/clear", body: { confirm: true, clearanceNote: " \t\n " } },
  ];

  for (const { path, body } of invalidRequests) {
    resetContestResultRows([{ winnerVotes: 10, runnerUpVotes: 5 }]);
    const response = await request(path, {
      method: "POST",
      body: JSON.stringify(body),
    }, true);

    assert.equal(response.status, 400);
    const results = await request("/studio/contest-results", {}, true);
    const [result] = (await results.json() as {
      results: Array<{ status: string; clearanceNote: string | null }>;
    }).results;
    assert.equal(result.status, "draft");
    assert.equal(result.clearanceNote, null);
  }
});

test("an owner can clear a winning result once and records the note and timestamp", async () => {
  resetContestResultRows([{ winnerVotes: 10, runnerUpVotes: 5 }]);

  const response = await clear();
  assert.equal(response.status, 200);
  const body = await response.json() as {
    status: string;
    clearanceNote: string | null;
    clearedAt: string;
    history: Array<{
      changeType: string;
      reason: string;
      changedAt: string;
      snapshot: { winnerName: string; winnerVotes: number };
    }>;
  };
  assert.equal(body.status, "cleared");
  assert.equal(body.clearanceNote, "Reviewed against both contest apps.");
  assert.ok(Number.isFinite(Date.parse(body.clearedAt)));
  assert.equal(body.history.length, 1);
  assert.equal(body.history[0].changeType, "clearance");
  assert.equal(body.history[0].reason, body.clearanceNote);
  assert.equal(body.history[0].snapshot.winnerName, "Winner");
  assert.equal(body.history[0].snapshot.winnerVotes, 10);
  assert.ok(Number.isFinite(Date.parse(body.history[0].changedAt)));
  assert.equal(getContestResultHistoryForTest().length, 1);
  const listed = await request("/studio/contest-results", {}, true);
  const listedResult = (await listed.json() as { results: Array<typeof body> }).results[0];
  assert.equal(listedResult.history[0].reason, body.history[0].reason);

  const secondResponse = await clear();
  assert.equal(secondResponse.status, 409);
  assert.match((await secondResponse.json() as { error: string }).error, /already been cleared/);
});

test("official corrections append complete snapshots and reasons without replacing earlier history", async () => {
  resetContestResultRows([{
    status: "cleared",
    clearanceNote: "Initially verified against both contest apps.",
    clearedAt: new Date("2026-10-30T12:00:00.000Z"),
  }]);

  const legacyList = await request("/studio/contest-results", {}, true);
  const [legacyResult] = (await legacyList.json() as { results: Array<{
    history: Array<{ changeType: string; reason: string; snapshot: { winnerName: string } }>;
  }> }).results;
  assert.equal(legacyResult.history.length, 1);
  assert.equal(legacyResult.history[0].changeType, "clearance");
  assert.equal(legacyResult.history[0].reason, "Initially verified against both contest apps.");
  assert.equal(legacyResult.history[0].snapshot.winnerName, "Winner");
  assert.equal(getContestResultHistoryForTest().length, 0);

  const firstResponse = await request("/studio/contest-results/1/correct", {
    method: "POST",
    body: JSON.stringify(correctionBody()),
  }, true);
  assert.equal(firstResponse.status, 200);
  const first = await firstResponse.json() as {
    winnerName: string;
    status: string;
    history: Array<{
      changeType: string;
      reason: string;
      changedAt: string;
      snapshot: { winnerName: string; winnerVotes: number };
    }>;
  };
  assert.equal(first.status, "cleared");
  assert.equal(first.winnerName, "Corrected winner");
  assert.deepEqual(first.history.map(({ changeType, reason, snapshot }) => ({
    changeType,
    reason,
    winnerName: snapshot.winnerName,
  })), [
    {
      changeType: "clearance",
      reason: "Initially verified against both contest apps.",
      winnerName: "Winner",
    },
    {
      changeType: "correction",
      reason: "Verified the final bracket against both contest apps.",
      winnerName: "Corrected winner",
    },
  ]);
  assert.equal(first.history[0].snapshot.winnerVotes, 10);
  assert.equal(first.history[1].snapshot.winnerVotes, 18);
  assert.ok(Date.parse(first.history[1].changedAt) > Date.parse(first.history[0].changedAt));

  const secondResponse = await request("/studio/contest-results/1/correct", {
    method: "POST",
    body: JSON.stringify(correctionBody({
      winnerName: "Final corrected winner",
      winnerVotes: 20,
      runnerUpVotes: 8,
      correctionReason: "A second review corrected the verified vote total.",
    })),
  }, true);
  assert.equal(secondResponse.status, 200);
  const second = await secondResponse.json() as typeof first;
  assert.deepEqual(second.history.map((entry) => entry.snapshot.winnerName), [
    "Winner",
    "Corrected winner",
    "Final corrected winner",
  ]);
  assert.deepEqual(second.history.map((entry) => entry.reason), [
    "Initially verified against both contest apps.",
    "Verified the final bracket against both contest apps.",
    "A second review corrected the verified vote total.",
  ]);
  assert.equal(getContestResultHistoryForTest().length, 3);
  assert.equal(getContestResultRowsForTest()[0].winnerName, "Final corrected winner");

  const refreshed = await request("/studio/contest-results", {}, true);
  const [saved] = (await refreshed.json() as { results: Array<typeof second> }).results;
  assert.deepEqual(saved.history.map((entry) => entry.snapshot.winnerVotes), [10, 18, 20]);
});

test("official correction requires a cleared result, a valid winner, and a reason", async () => {
  resetContestResultRows([{ status: "draft" }]);
  const draftCorrection = await request("/studio/contest-results/1/correct", {
    method: "POST",
    body: JSON.stringify(correctionBody()),
  }, true);
  assert.equal(draftCorrection.status, 409);

  resetContestResultRows([{
    status: "cleared",
    clearanceNote: "Verified.",
    clearedAt: new Date("2026-10-30T12:00:00.000Z"),
  }]);
  for (const body of [
    correctionBody({ correctionReason: "   " }),
    correctionBody({ winnerName: "Runner-up", runnerUpName: " Runner-up " }),
    correctionBody({ winnerVotes: 7, runnerUpVotes: 7 }),
  ]) {
    const response = await request("/studio/contest-results/1/correct", {
      method: "POST",
      body: JSON.stringify(body),
    }, true);
    assert.ok([400, 409].includes(response.status));
  }
  assert.equal(getContestResultHistoryForTest().length, 0);
  assert.equal(getContestResultRowsForTest()[0].winnerName, "Winner");
});

test("official corrections cannot change a result while its email is sending", async () => {
  resetContestResultRows([{
    status: "cleared",
    clearanceNote: "Verified.",
    clearedAt: new Date("2026-10-30T12:00:00.000Z"),
    emailDeliveryStatus: "sending",
  }]);
  const response = await request("/studio/contest-results/1/correct", {
    method: "POST",
    body: JSON.stringify(correctionBody()),
  }, true);
  assert.equal(response.status, 409);
  assert.equal(getContestResultRowsForTest()[0].winnerName, "Winner");
  assert.equal(getContestResultHistoryForTest().length, 0);
});

test("an owner can edit every result field while the result remains a draft", async () => {
  resetContestResultRows([{ status: "draft" }]);
  const edited = {
    eventTitle: "  Corrected event  ",
    division: "  Finals  ",
    winnerName: "  Updated winner  ",
    winnerHandle: "  @updated  ",
    runnerUpName: "  Updated runner-up  ",
    winnerVotes: 28,
    runnerUpVotes: 13,
    coreScore: 91,
    base44Summary: "  Corrected bracket and result in Base44.  ",
    viralReelSummary: "  Corrected matching result in Viral Reel.  ",
  };

  const response = await request("/studio/contest-results/1", {
    method: "PATCH",
    body: JSON.stringify(edited),
  }, true);
  assert.equal(response.status, 200);
  const result = await response.json() as typeof edited & {
    status: string;
    clearanceNote: string | null;
    createdAt: string;
    clearedAt: string | null;
  };
  assert.equal(result.eventTitle, "Corrected event");
  assert.equal(result.division, "Finals");
  assert.equal(result.winnerName, "Updated winner");
  assert.equal(result.winnerHandle, "@updated");
  assert.equal(result.runnerUpName, "Updated runner-up");
  assert.equal(result.winnerVotes, 28);
  assert.equal(result.runnerUpVotes, 13);
  assert.equal(result.coreScore, 91);
  assert.equal(result.base44Summary, "Corrected bracket and result in Base44.");
  assert.equal(result.viralReelSummary, "Corrected matching result in Viral Reel.");
  assert.equal(result.status, "draft");
  assert.equal(result.clearanceNote, null);
  assert.equal(result.clearedAt, null);

  const refreshed = await request("/studio/contest-results", {}, true);
  const [savedDraft] = (await refreshed.json() as { results: Array<typeof result> }).results;
  assert.equal(savedDraft.eventTitle, "Corrected event");
  assert.equal(savedDraft.winnerName, "Updated winner");
  assert.equal(savedDraft.winnerVotes, 28);
  assert.equal(savedDraft.base44Summary, "Corrected bracket and result in Base44.");
});

test("draft edits reject invalid details, missing results, and cleared results", async () => {
  resetContestResultRows();
  const duplicateParticipants = await request("/studio/contest-results/1", {
    method: "PATCH",
    body: JSON.stringify({ ...createBody(), runnerUpName: " Winner " }),
  }, true);
  assert.equal(duplicateParticipants.status, 400);

  const missingResult = await request("/studio/contest-results/99", {
    method: "PATCH",
    body: JSON.stringify(createBody()),
  }, true);
  assert.equal(missingResult.status, 404);

  resetContestResultRows([{ status: "cleared", clearanceNote: "Verified.", clearedAt: new Date() }]);
  const clearedBefore = getContestResultRowsForTest()[0];
  const clearedEdit = await request("/studio/contest-results/1", {
    method: "PATCH",
    body: JSON.stringify({ ...createBody(), eventTitle: "Changed after clearance" }),
  }, true);
  assert.equal(clearedEdit.status, 409);
  const clearedAfter = getContestResultRowsForTest()[0];
  assert.deepEqual(clearedAfter, clearedBefore);
});

test("simultaneous clear requests produce one clearance using the winning request's details", async () => {
  resetContestResultRows([{ winnerVotes: 10, runnerUpVotes: 5 }]);

  const notes = ["First owner review.", "Second owner review."];
  const responses = await Promise.all(notes.map((note) => clear(1, note)));
  const successfulResponses = responses.filter((response) => response.status === 200);
  const conflicts = responses.filter((response) => response.status === 409);

  assert.equal(successfulResponses.length, 1);
  assert.equal(conflicts.length, 1);
  const successfulBody = await successfulResponses[0].json() as {
    status: string;
    clearanceNote: string | null;
    clearedAt: string;
  };
  assert.equal(successfulBody.status, "cleared");
  assert.ok(notes.includes(successfulBody.clearanceNote ?? ""));
  assert.ok(Number.isFinite(Date.parse(successfulBody.clearedAt)));

  const conflictBody = await conflicts[0].json() as { error: string };
  assert.match(conflictBody.error, /already been cleared|another session/);

  const results = await request("/studio/contest-results", {}, true);
  const [stored] = (await results.json() as { results: Array<{
    status: string;
    clearanceNote: string | null;
    clearedAt: string | null;
  }> }).results;
  assert.equal(stored.status, "cleared");
  assert.equal(stored.clearanceNote, successfulBody.clearanceNote);
  assert.equal(stored.clearedAt, successfulBody.clearedAt);
});

test("a draft cannot be emailed, even when the owner confirms", async () => {
  resetContestResultRows([{ status: "draft" }]);

  const response = await request("/studio/contest-results/1/email", {
    method: "POST",
    body: JSON.stringify({ confirm: true }),
  }, true);

  assert.equal(response.status, 409);
  assert.match((await response.json() as { error: string }).error, /Only an owner-cleared final/);
  const results = await request("/studio/contest-results", {}, true);
  assert.equal((await results.json() as { results: Array<{ emailDeliveryStatus: string }> }).results[0].emailDeliveryStatus, "not_sent");
});

test("an uncleared email configuration is reported without sending", async () => {
  resetContestResultRows([{
    status: "cleared",
    clearanceNote: "Verified against both apps.",
    clearedAt: new Date("2026-10-02T12:00:00.000Z"),
  }]);
  delete process.env.CONTEST_RESULTS_EMAIL_TO;
  delete process.env.CONTEST_RESULTS_EMAIL_FROM;

  const response = await request("/studio/contest-results/1/email", {
    method: "POST",
    body: JSON.stringify({ confirm: true }),
  }, true);

  assert.equal(response.status, 503);
  assert.match((await response.json() as { error: string }).error, /recipient is not configured/);
  const results = await request("/studio/contest-results", {}, true);
  const body = await results.json() as {
    emailRecipient: string | null;
    results: Array<{ emailDeliveryStatus: string }>;
  };
  assert.equal(body.emailRecipient, null);
  assert.equal(body.results[0].emailDeliveryStatus, "not_sent");
});

test("a missing sender is distinguished from provider delivery failure", async () => {
  resetContestResultRows([{
    status: "cleared",
    clearanceNote: "Verified against both apps.",
    clearedAt: new Date("2026-10-02T12:00:00.000Z"),
  }]);
  process.env.CONTEST_RESULTS_EMAIL_TO = "results@example.test";
  delete process.env.CONTEST_RESULTS_EMAIL_FROM;
  try {
    const response = await request("/studio/contest-results/1/email", {
      method: "POST",
      body: JSON.stringify({ confirm: true }),
    }, true);
    assert.equal(response.status, 503);
    assert.match((await response.json() as { error: string }).error, /sender is not configured/);
    const results = await request("/studio/contest-results", {}, true);
    const body = await results.json() as { results: Array<{ emailDeliveryStatus: string }> };
    assert.equal(body.results[0].emailDeliveryStatus, "not_sent");
  } finally {
    delete process.env.CONTEST_RESULTS_EMAIL_TO;
    delete process.env.CONTEST_RESULTS_EMAIL_FROM;
  }
});

test("an owner can email a cleared result once and sees the saved delivery status", async () => {
  resetContestResultRows([{
    status: "cleared",
    clearanceNote: "Verified against both apps.",
    clearedAt: new Date("2026-10-02T12:00:00.000Z"),
  }]);
  process.env.CONTEST_RESULTS_EMAIL_TO = "results@example.test";
  process.env.CONTEST_RESULTS_EMAIL_FROM = "contest@example.test";
  const originalProxy = ReplitConnectors.prototype.proxy;
  let sentRequest: { connectorName: string; path: string; options?: { method?: string; headers?: Record<string, string>; body?: unknown } } | undefined;
  ReplitConnectors.prototype.proxy = async function (connectorName, path, options) {
    sentRequest = { connectorName, path, options };
    return new Response(JSON.stringify({ id: "email_test_1" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    const response = await request("/studio/contest-results/1/email", {
      method: "POST",
      body: JSON.stringify({ confirm: true }),
    }, true);
    assert.equal(response.status, 200);
  const body = await response.json() as { emailDeliveryStatus: string; emailSentAt: string | null };
    assert.equal(body.emailDeliveryStatus, "sent");
  assert.ok(Number.isFinite(Date.parse(body.emailSentAt ?? "")));
    assert.equal(body.emailDeliveryStatus, "sent");
    assert.equal(sentRequest?.connectorName, "resend");
    assert.equal(sentRequest?.path, "/emails");
    assert.equal(sentRequest?.options?.method, "POST");
    assert.equal(sentRequest?.options?.headers?.["Idempotency-Key"], "contest-result-1");
    const mail = sentRequest?.options?.body as { to: string; from: string; text: string };
    assert.equal(mail.to, "results@example.test");
    assert.equal(mail.from, "contest@example.test");
    assert.match(mail.text, /Vote winner: Winner/);
    assert.equal(getContestResultRowsForTest()[0].emailProviderId, "email_test_1");

    const secondResponse = await request("/studio/contest-results/1/email", {
      method: "POST",
      body: JSON.stringify({ confirm: true }),
    }, true);
    assert.equal(secondResponse.status, 409);
  } finally {
    ReplitConnectors.prototype.proxy = originalProxy;
    delete process.env.CONTEST_RESULTS_EMAIL_TO;
    delete process.env.CONTEST_RESULTS_EMAIL_FROM;
  }
});

test("simultaneous email requests send once and return a conflict to the losing owner", async () => {
  resetContestResultRows([{
    status: "cleared",
    clearanceNote: "Verified against both apps.",
    clearedAt: new Date("2026-10-02T12:00:00.000Z"),
  }]);
  process.env.CONTEST_RESULTS_EMAIL_TO = "results@example.test";
  process.env.CONTEST_RESULTS_EMAIL_FROM = "contest@example.test";
  const originalProxy = ReplitConnectors.prototype.proxy;
  let providerCalls = 0;
  let releaseProvider!: () => void;
  let signalProviderStarted!: () => void;
  const providerGate = new Promise<void>((resolve) => {
    releaseProvider = resolve;
  });
  const providerStarted = new Promise<void>((resolve) => {
    signalProviderStarted = resolve;
  });
  ReplitConnectors.prototype.proxy = async function () {
    providerCalls += 1;
    signalProviderStarted();
    await providerGate;
    return new Response(JSON.stringify({ id: "email_concurrent_1" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    const winningRequest = request("/studio/contest-results/1/email", {
      method: "POST",
      body: JSON.stringify({ confirm: true }),
    }, true);
    await providerStarted;

    const losingResponse = await request("/studio/contest-results/1/email", {
      method: "POST",
      body: JSON.stringify({ confirm: true }),
    }, true);
    assert.equal(losingResponse.status, 409);
    assert.match((await losingResponse.json() as { error: string }).error, /already being emailed|already been sent/);
    assert.equal(providerCalls, 1);

    releaseProvider();
    const winningResponse = await winningRequest;
    assert.equal(winningResponse.status, 200);
    assert.equal((await winningResponse.json() as { emailDeliveryStatus: string }).emailDeliveryStatus, "sent");
    assert.equal(providerCalls, 1);
    assert.equal(getContestResultRowsForTest()[0].emailProviderId, "email_concurrent_1");
  } finally {
    releaseProvider();
    ReplitConnectors.prototype.proxy = originalProxy;
    delete process.env.CONTEST_RESULTS_EMAIL_TO;
    delete process.env.CONTEST_RESULTS_EMAIL_FROM;
  }
});

function signedWebhookRequest(body: unknown, options: {
  eventId?: string;
  timestamp?: number;
  secret?: string;
  signatureOverride?: string;
} = {}): Promise<Response> {
  const eventId = options.eventId ?? "evt_test_1";
  const timestamp = options.timestamp ?? Math.floor(Date.now() / 1000);
  const rawBody = JSON.stringify(body);
  const secret = options.secret ?? process.env.RESEND_WEBHOOK_SECRET!;
  const digest = createHmac("sha256", Buffer.from(secret.slice("whsec_".length), "base64"))
    .update(`${eventId}.${timestamp}.${rawBody}`)
    .digest("base64");
  const signature = options.signatureOverride ?? `v1,${digest}`;
  return fetch(`${baseUrl}/webhooks/resend`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "svix-id": eventId,
      "svix-timestamp": String(timestamp),
      "svix-signature": signature,
    },
    body: rawBody,
  });
}

test("the public Resend webhook verifies exact raw request bytes", async () => {
  resetContestResultRows([{
    status: "cleared",
    emailDeliveryStatus: "sent",
    emailProviderId: "email_public_route",
  }]);
  const testSecret = `whsec_${Buffer.from("test webhook signing secret with enough bytes").toString("base64")}`;
  process.env.RESEND_WEBHOOK_SECRET = testSecret;

  try {
    const eventId = "evt_public_exact_bytes";
    const timestamp = String(Math.floor(Date.now() / 1000));
    const rawBody = [
      "{",
      '  "type": "email.delivered",',
      '  "created_at": "2026-10-31T12:00:01.000Z",',
      '  "data": { "email_id": "email_public_route" },',
      '  "note": "café 🏀"',
      "}",
    ].join("\n");
    const signature = createHmac(
      "sha256",
      Buffer.from(testSecret.slice("whsec_".length), "base64"),
    )
      .update(`${eventId}.${timestamp}.${rawBody}`)
      .digest("base64");
    const headers = {
      "Content-Type": "application/json",
      "svix-id": eventId,
      "svix-timestamp": timestamp,
      "svix-signature": `v1,${signature}`,
    };

    const verified = await fetch(`${publicApiBaseUrl}/api/webhooks/resend`, {
      method: "POST",
      headers,
      body: Buffer.from(rawBody, "utf8"),
    });
    assert.equal(verified.status, 204);
    assert.equal(getContestResultRowsForTest()[0].emailDeliveryStatus, "delivered");
    assert.equal(getContestResultRowsForTest()[0].emailLastWebhookEventId, eventId);

    const changedBody = rawBody.replace("email.delivered", "email.bounced");
    const changed = await fetch(`${publicApiBaseUrl}/api/webhooks/resend`, {
      method: "POST",
      headers,
      body: Buffer.from(changedBody, "utf8"),
    });
    assert.equal(changed.status, 401);

    const invalidSignature = await fetch(`${publicApiBaseUrl}/api/webhooks/resend`, {
      method: "POST",
      headers: { ...headers, "svix-signature": "v1,Zm9yZ2Vk" },
      body: Buffer.from(rawBody, "utf8"),
    });
    assert.equal(invalidSignature.status, 401);
    assert.equal(getContestResultRowsForTest()[0].emailDeliveryStatus, "delivered");
  } finally {
    delete process.env.RESEND_WEBHOOK_SECRET;
  }
});

test("verified Resend events update owner-visible delivery status and ignore old duplicates", async () => {
  resetContestResultRows([{
    status: "cleared",
    emailDeliveryStatus: "sent",
    emailProviderId: "email_tracking_1",
  }]);
  const testSecret = `whsec_${Buffer.from("test webhook signing secret with enough bytes").toString("base64")}`;
  process.env.RESEND_WEBHOOK_SECRET = testSecret;
  process.env.CONTEST_RESULTS_EMAIL_FROM = "contest@example.test";
  process.env.CONTEST_RESULTS_OWNER_EMAIL = "owner@example.test";
  const originalProxy = ReplitConnectors.prototype.proxy;
  const alertRequests: Array<{ options?: { headers?: Record<string, string>; body?: unknown } }> = [];
  ReplitConnectors.prototype.proxy = async function (_connectorName, _path, options) {
    alertRequests.push({ options });
    return new Response(JSON.stringify({ id: "owner_alert_1" }), { status: 200 });
  };
  try {
    const delivered = { type: "email.delivered", created_at: "2026-10-31T12:00:01.000Z", data: { email_id: "email_tracking_1" } };
    const deliveredResponse = await signedWebhookRequest(delivered, { eventId: "evt_delivered" });
    assert.equal(deliveredResponse.status, 204);
    const deliveredResults = await request("/studio/contest-results", {}, true);
    const [deliveredOwnerView] = (await deliveredResults.json() as { results: Array<{ emailDeliveryStatus: string }> }).results;
    assert.equal(deliveredOwnerView.emailDeliveryStatus, "delivered");

    const newer = { type: "email.bounced", created_at: "2026-10-31T12:00:02.000Z", data: { email_id: "email_tracking_1" } };
    const newerResponse = await signedWebhookRequest(newer, { eventId: "evt_newer" });
    assert.equal(newerResponse.status, 204);
    assert.equal(alertRequests.length, 1);
    const bounceAlert = alertRequests[0].options?.body as { to: string; subject: string; text: string };
    assert.equal(bounceAlert.to, "owner@example.test");
    assert.match(bounceAlert.subject, /bounced/);
    assert.match(bounceAlert.text, /Test event \(Open\).*bounced/);
    assert.match(alertRequests[0].options?.headers?.["Idempotency-Key"] ?? "", /^contest-result-alert-1-[a-f0-9]{64}$/);

    const older = { type: "email.delivered", created_at: "2026-10-31T12:00:01.000Z", data: { email_id: "email_tracking_1" } };
    const olderResponse = await signedWebhookRequest(older, { eventId: "evt_older" });
    assert.equal(olderResponse.status, 204);
    assert.equal(alertRequests.length, 1);

    const results = await request("/studio/contest-results", {}, true);
    const [ownerVisible] = (await results.json() as { results: Array<{ emailDeliveryStatus: string }> }).results;
    const stored = getContestResultRowsForTest()[0];
    assert.equal(ownerVisible.emailDeliveryStatus, "bounced");
    assert.equal(stored.emailDeliveryStatus, "bounced");

    const complained = { type: "email.complained", created_at: "2026-10-31T12:00:03.000Z", data: { email_id: "email_tracking_1" } };
    const complainedResponse = await signedWebhookRequest(complained, { eventId: "evt_complained" });
    assert.equal(complainedResponse.status, 204);
    assert.equal(alertRequests.length, 2);
    const complaintAlert = alertRequests[1].options?.body as { to: string; subject: string };
    assert.equal(complaintAlert.to, "owner@example.test");
    assert.match(complaintAlert.subject, /complained/);
    const duplicateComplaint = await signedWebhookRequest(complained, { eventId: "evt_complained" });
    assert.equal(duplicateComplaint.status, 204);
    assert.equal(alertRequests.length, 2);
    const finalResults = await request("/studio/contest-results", {}, true);
    const [finalOwnerView] = (await finalResults.json() as { results: Array<{ emailDeliveryStatus: string }> }).results;
    const finalStored = getContestResultRowsForTest()[0];
    assert.equal(finalOwnerView.emailDeliveryStatus, "complained");
    assert.equal(finalStored.emailLastWebhookEventId, "evt_complained");
    assert.equal(finalStored.emailLastWebhookAt?.toISOString(), "2026-10-31T12:00:03.000Z");
  } finally {
    ReplitConnectors.prototype.proxy = originalProxy;
    delete process.env.RESEND_WEBHOOK_SECRET;
    delete process.env.CONTEST_RESULTS_EMAIL_FROM;
    delete process.env.CONTEST_RESULTS_OWNER_EMAIL;
  }
});

test("owner notification failures do not expose provider payloads or fail webhook delivery", async () => {
  resetContestResultRows([{
    status: "cleared",
    emailDeliveryStatus: "sent",
    emailProviderId: "email_tracking_1",
  }]);
  const testSecret = `whsec_${Buffer.from("test webhook signing secret with enough bytes").toString("base64")}`;
  process.env.RESEND_WEBHOOK_SECRET = testSecret;
  process.env.CONTEST_RESULTS_EMAIL_FROM = "contest@example.test";
  process.env.CONTEST_RESULTS_OWNER_EMAIL = "owner@example.test";
  const originalProxy = ReplitConnectors.prototype.proxy;
  let providerCalls = 0;
  ReplitConnectors.prototype.proxy = async function () {
    providerCalls += 1;
    if (providerCalls === 1) {
      return new Response("private provider rejection payload", { status: 503 });
    }
    throw new Error("private provider exception payload");
  };
  try {
    const bounced = await signedWebhookRequest({
      type: "email.bounced",
      created_at: "2026-10-31T12:00:02.000Z",
      data: { email_id: "email_tracking_1" },
    }, { eventId: "evt_failed_alert" });
    assert.equal(bounced.status, 204);
    assert.equal(await bounced.text(), "");
    assert.equal(getContestResultRowsForTest()[0].emailDeliveryStatus, "bounced");

    const complained = await signedWebhookRequest({
      type: "email.complained",
      created_at: "2026-10-31T12:00:03.000Z",
      data: { email_id: "email_tracking_1" },
    }, { eventId: "evt_thrown_alert" });
    assert.equal(complained.status, 204);
    const body = await complained.text();
    assert.doesNotMatch(body, /private provider/);
    assert.equal(providerCalls, 2);
    assert.equal(getContestResultRowsForTest()[0].emailDeliveryStatus, "complained");
  } finally {
    ReplitConnectors.prototype.proxy = originalProxy;
    delete process.env.RESEND_WEBHOOK_SECRET;
    delete process.env.CONTEST_RESULTS_EMAIL_FROM;
    delete process.env.CONTEST_RESULTS_OWNER_EMAIL;
  }
});

test("forged, stale, and unknown-message webhook events cannot change delivery status", async () => {
  resetContestResultRows([{
    status: "cleared",
    emailDeliveryStatus: "delivered",
    emailProviderId: "email_tracking_1",
  }]);
  const testSecret = `whsec_${Buffer.from("test webhook signing secret with enough bytes").toString("base64")}`;
  process.env.RESEND_WEBHOOK_SECRET = testSecret;
  try {
    const event = { type: "email.complained", created_at: "2026-10-31T12:00:02.000Z", data: { email_id: "email_tracking_1" } };
    const forged = await signedWebhookRequest(event, { signatureOverride: "v1,Zm9yZ2Vk" });
    assert.equal(forged.status, 401);
    const stale = await signedWebhookRequest(event, { timestamp: Math.floor(Date.now() / 1000) - 301 });
    assert.equal(stale.status, 401);
    const unknown = await signedWebhookRequest({
      ...event,
      data: { email_id: "not-a-result-email" },
    });
    assert.equal(unknown.status, 404);

    const results = await request("/studio/contest-results", {}, true);
    const [stored] = (await results.json() as { results: Array<{ emailDeliveryStatus: string }> }).results;
    assert.equal(stored.emailDeliveryStatus, "delivered");
  } finally {
    delete process.env.RESEND_WEBHOOK_SECRET;
  }
});

test("a provider rejection is visible and can be retried", async () => {
  resetContestResultRows([{
    status: "cleared",
    clearanceNote: "Verified against both apps.",
    clearedAt: new Date("2026-10-02T12:00:00.000Z"),
  }]);
  process.env.CONTEST_RESULTS_EMAIL_TO = "results@example.test";
  process.env.CONTEST_RESULTS_EMAIL_FROM = "contest@example.test";
  const originalProxy = ReplitConnectors.prototype.proxy;
  let attempt = 0;
  ReplitConnectors.prototype.proxy = async function () {
    attempt += 1;
    return new Response(JSON.stringify({ error: "Provider detail must stay private." }), { status: 503 });
  };

  try {
    const response = await request("/studio/contest-results/1/email", {
      method: "POST",
      body: JSON.stringify({ confirm: true }),
    }, true);
    assert.equal(response.status, 502);
    assert.match((await response.json() as { error: string }).error, /email service rejected/);
    const results = await request("/studio/contest-results", {}, true);
    const [result] = (await results.json() as { results: Array<{ emailDeliveryStatus: string; emailDeliveryError: string | null }> }).results;
    assert.equal(result.emailDeliveryStatus, "failed");
    assert.match(result.emailDeliveryError ?? "", /email service rejected/);
    assert.doesNotMatch(result.emailDeliveryError ?? "", /Provider detail/);

    ReplitConnectors.prototype.proxy = async function () {
      attempt += 1;
      return new Response(JSON.stringify({ id: "email_retry" }), { status: 200 });
    };
    const retry = await request("/studio/contest-results/1/email", {
      method: "POST",
      body: JSON.stringify({ confirm: true }),
    }, true);
    assert.equal(retry.status, 200);
    assert.equal(attempt, 2);
  } finally {
    ReplitConnectors.prototype.proxy = originalProxy;
    delete process.env.CONTEST_RESULTS_EMAIL_TO;
    delete process.env.CONTEST_RESULTS_EMAIL_FROM;
  }
});

test("an accepted delivery with a lost response can be retried with the same idempotency key", async () => {
  resetContestResultRows([{
    status: "cleared",
    clearanceNote: "Verified against both apps.",
    clearedAt: new Date("2026-10-02T12:00:00.000Z"),
  }]);
  process.env.CONTEST_RESULTS_EMAIL_TO = "results@example.test";
  process.env.CONTEST_RESULTS_EMAIL_FROM = "contest@example.test";
  const originalProxy = ReplitConnectors.prototype.proxy;
  const idempotencyKeys: string[] = [];
  let attempt = 0;
  ReplitConnectors.prototype.proxy = async function (_connectorName, _path, options) {
    attempt += 1;
    idempotencyKeys.push(options?.headers?.["Idempotency-Key"] ?? "");
    if (attempt === 1) {
      // The provider accepted the message, but the client never received its response.
      throw new Error("Provider response timed out after acceptance.");
    }
    return new Response(JSON.stringify({ id: "email_accepted_once" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    const timedOut = await request("/studio/contest-results/1/email", {
      method: "POST",
      body: JSON.stringify({ confirm: true }),
    }, true);
    assert.equal(timedOut.status, 502);
    assert.match((await timedOut.json() as { error: string }).error, /could not send this result/);

    const afterTimeout = await request("/studio/contest-results", {}, true);
    const [failedResult] = (await afterTimeout.json() as {
      results: Array<{ emailDeliveryStatus: string; emailDeliveryError: string | null }>;
    }).results;
    assert.equal(failedResult.emailDeliveryStatus, "failed");
    assert.match(failedResult.emailDeliveryError ?? "", /could not send this result/);
    assert.equal(getContestResultRowsForTest()[0].emailDeliveryStatus, "failed");

    const retry = await request("/studio/contest-results/1/email", {
      method: "POST",
      body: JSON.stringify({ confirm: true }),
    }, true);
    assert.equal(retry.status, 200);
    const retryBody = await retry.json() as {
      emailDeliveryStatus: string;
      emailSentAt: string | null;
    };
    assert.equal(retryBody.emailDeliveryStatus, "sent");
    assert.ok(Number.isFinite(Date.parse(retryBody.emailSentAt ?? "")));

    assert.deepEqual(idempotencyKeys, ["contest-result-1", "contest-result-1"]);
    assert.equal(attempt, 2);
    const saved = getContestResultRowsForTest()[0];
    assert.equal(saved.emailDeliveryStatus, "sent");
    assert.equal(saved.emailProviderId, "email_accepted_once");
    assert.equal(saved.emailDeliveryError, null);
  } finally {
    ReplitConnectors.prototype.proxy = originalProxy;
    delete process.env.CONTEST_RESULTS_EMAIL_TO;
    delete process.env.CONTEST_RESULTS_EMAIL_FROM;
  }
});
