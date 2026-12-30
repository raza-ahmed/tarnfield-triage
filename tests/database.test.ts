import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, afterEach, expect, test } from "vitest";

// These run against the database in .env.local. Every test is rolled back, so
// nothing is left behind, even in the append-only tables.

const client = new Client({
  connectionString: process.env.DATABASE_URL_UNPOOLED,
});

beforeAll(async () => {
  if (!process.env.DATABASE_URL_UNPOOLED) {
    throw new Error("Set DATABASE_URL_UNPOOLED in .env.local to run these tests.");
  }
  await client.connect();
});
afterAll(() => client.end());
beforeEach(() => client.query("begin"));
afterEach(() => client.query("rollback"));

async function addSubmission() {
  const workspace = await client.query(
    "insert into workspaces (visitor_id) values (gen_random_uuid()) returning id",
  );
  const submission = await client.query(
    `insert into submissions
       (workspace_id, broker, email_from, email_subject, email_body, received_at, waiting_since)
     values ($1, 'Test broker', 'a@example.com', 'Test', 'Test', now(), now())
     returning id`,
    [workspace.rows[0].id],
  );
  return {
    workspaceId: workspace.rows[0].id as string,
    submissionId: submission.rows[0].id as string,
  };
}

async function addDecision(fields: {
  action?: string;
  reason?: string;
  decidedBy?: string | null;
  referredTo?: string | null;
}) {
  const { workspaceId, submissionId } = await addSubmission();
  const {
    action = "quote",
    reason = "Inside the guide",
    decidedBy = "peter-lang",
    referredTo = null,
  } = fields;
  return client.query(
    `insert into decisions
       (workspace_id, submission_id, action, reason, decided_by, decided_as, referred_to, guide_version, snapshot)
     values ($1, $2, $3, $4, $5, 'underwriter', $6, 'v1', '{}')`,
    [workspaceId, submissionId, action, reason, decidedBy, referredTo],
  );
}

test("the five people are seeded, one for each role", async () => {
  const { rows } = await client.query("select name, role from users order by role");
  expect(rows).toEqual([
    { name: "Maya Collins", role: "assistant" },
    { name: "Peter Lang", role: "underwriter" },
    { name: "Ruth Adeyemi", role: "senior_underwriter" },
    { name: "Helen Marsh", role: "chief_underwriting_officer" },
    { name: "Owen Price", role: "compliance" },
  ]);
});

test("a decision can be added", async () => {
  await addDecision({});
  const { rows } = await client.query("select action from decisions where reason = 'Inside the guide'");
  expect(rows.length).toBeGreaterThan(0);
});

test.each([
  ["update", "update decisions set reason = 'Changed'"],
  ["delete", "delete from decisions"],
  ["truncate", "truncate decisions"],
])("a decision cannot be changed: %s", async (_name, statement) => {
  await addDecision({});
  await expect(client.query(statement)).rejects.toThrow("decisions is append-only");
});

test.each([
  ["update", "update activity_log set action = 'Changed'"],
  ["delete", "delete from activity_log"],
  ["truncate", "truncate activity_log"],
])("the activity log cannot be changed: %s", async (_name, statement) => {
  const { workspaceId } = await addSubmission();
  await client.query(
    "insert into activity_log (workspace_id, action) values ($1, 'Test')",
    [workspaceId],
  );
  await expect(client.query(statement)).rejects.toThrow("activity_log is append-only");
});

test("a decision needs a reason", async () => {
  await expect(addDecision({ reason: "  " })).rejects.toThrow("decision_has_reason");
});

test("a decision needs a named person", async () => {
  await expect(addDecision({ decidedBy: null })).rejects.toThrow("decided_by");
  await client.query("rollback");
  await client.query("begin");
  await expect(addDecision({ decidedBy: "nobody" })).rejects.toThrow("foreign key");
});

test("a referral needs someone to receive it", async () => {
  await expect(addDecision({ action: "refer" })).rejects.toThrow("referral_has_receiver");
});

test("a value without a source is refused, and a missing value is allowed", async () => {
  const { submissionId } = await addSubmission();
  const run = await client.query(
    `insert into agent_runs (submission_id, agent, model, prompt_version, is_live, input_documents, started_at)
     values ($1, 'reader', 'test', 'test', false, '[]', now()) returning id`,
    [submissionId],
  );
  const add = (field: string, value: string | null, status: string) =>
    client.query(
      `insert into extracted_values (submission_id, agent_run_id, field, value, status)
       values ($1, $2, $3, $4, $5)`,
      [submissionId, run.rows[0].id, field, value, status],
    );

  await add("claims", null, "missing");
  await expect(add("insured", "Test", "found")).rejects.toThrow(
    "value_has_source_or_is_missing",
  );
});

test("a broker email cannot be approved without a named person", async () => {
  const { submissionId } = await addSubmission();
  await expect(
    client.query(
      `insert into broker_emails (submission_id, subject, body, status)
       values ($1, 'Test', 'Test', 'approved')`,
      [submissionId],
    ),
  ).rejects.toThrow("approved_by_a_person");
});
