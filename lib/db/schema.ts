import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  date,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

// The 12 tables from PLAN.md section 9.
// Append-only protection for decisions and activity_log is in db/migrations.

export const role = pgEnum("role", [
  "assistant",
  "underwriter",
  "senior_underwriter",
  "chief_underwriting_officer",
  "compliance",
]);

export const waitingOn = pgEnum("waiting_on", [
  "assistant",
  "broker",
  "underwriter",
  "senior_underwriter",
  "chief_underwriting_officer",
]);

export const duplicateStatus = pgEnum("duplicate_status", [
  "possible",
  "duplicate",
  "not_duplicate",
]);

export const documentKind = pgEnum("document_kind", ["email", "pdf", "xlsx"]);

export const agent = pgEnum("agent", [
  "reader",
  "checker",
  "case_writer",
  "broker_email",
]);

export const valueStatus = pgEnum("value_status", [
  "found",
  "check_this",
  "missing",
]);

export const ruleOutcome = pgEnum("rule_outcome", [
  "pass",
  "refer",
  "cannot_check",
]);

export const emailStatus = pgEnum("email_status", ["draft", "approved"]);

export const decisionAction = pgEnum("decision_action", [
  "quote",
  "decline",
  "refer",
]);

const createdAt = timestamp("created_at", { withTimezone: true })
  .notNull()
  .defaultNow();

// One visitor's copy of the sample data. "Start fresh" adds a new one for the
// same visitor, so live runs can still be counted per visitor.
export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  visitorId: uuid("visitor_id").notNull(),
  createdAt,
});

// The seeded people. They are the same in every workspace.
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  role: role("role").notNull(),
});

export const submissions = pgTable("submissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id),
  broker: text("broker").notNull(),
  emailFrom: text("email_from").notNull(),
  emailSubject: text("email_subject").notNull(),
  emailBody: text("email_body").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull(),
  // Empty once the file is decided or closed as a duplicate.
  waitingOn: waitingOn("waiting_on"),
  waitingSince: timestamp("waiting_since", { withTimezone: true }).notNull(),
  duplicateStatus: duplicateStatus("duplicate_status"),
  duplicateOfId: uuid("duplicate_of_id").references(
    (): AnyPgColumn => submissions.id,
  ),
  // The number the policy system returned.
  policyRecordNumber: text("policy_record_number"),
  createdAt,
});

// The email itself is stored as a one-page document, so its values can have a
// source like any other.
export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  submissionId: uuid("submission_id")
    .notNull()
    .references(() => submissions.id),
  kind: documentKind("kind").notNull(),
  fileName: text("file_name").notNull(),
  path: text("path").notNull(),
});

export const agentRuns = pgTable("agent_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  submissionId: uuid("submission_id")
    .notNull()
    .references(() => submissions.id),
  agent: agent("agent").notNull(),
  model: text("model").notNull(),
  promptVersion: text("prompt_version").notNull(),
  // False for the saved results we ship. True when a visitor ran the agent.
  isLive: boolean("is_live").notNull(),
  inputDocuments: jsonb("input_documents").notNull(),
  output: jsonb("output"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  error: text("error"),
});

// What the Reader found. The original value is never overwritten: a fix goes in
// corrections. A missing fact still has a row, marked "missing".
export const extractedValues = pgTable(
  "extracted_values",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submissions.id),
    agentRunId: uuid("agent_run_id")
      .notNull()
      .references(() => agentRuns.id),
    field: text("field").notNull(),
    // Which building the value is about. Empty for facts about the whole file.
    building: integer("building"),
    value: text("value"),
    status: valueStatus("status").notNull(),
    documentId: uuid("document_id").references(() => documents.id),
    page: integer("page"),
    cell: text("cell"),
    snippet: text("snippet"),
    confirmedBy: text("confirmed_by").references(() => users.id),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  },
  (t) => [
    unique("one_value_per_field")
      .on(t.agentRunId, t.field, t.building)
      .nullsNotDistinct(),
    // Rule 4: a value has a document plus a page or cell, or it is missing.
    check(
      "value_has_source_or_is_missing",
      sql`(${t.status} = 'missing' and ${t.value} is null)
        or (${t.status} <> 'missing' and ${t.value} is not null
          and ${t.documentId} is not null
          and (${t.page} is not null or ${t.cell} is not null))`,
    ),
  ],
);

export const corrections = pgTable(
  "corrections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    valueId: uuid("value_id")
      .notNull()
      .references(() => extractedValues.id),
    newValue: text("new_value").notNull(),
    // Where the new value came from, in the person's words.
    note: text("note").notNull(),
    correctedBy: text("corrected_by")
      .notNull()
      .references(() => users.id),
    createdAt,
  },
  (t) => [check("correction_has_note", sql`trim(${t.note}) <> ''`)],
);

// The latest result for each guide rule. Replaced when a value changes.
export const ruleResults = pgTable(
  "rule_results",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submissions.id),
    guideVersion: text("guide_version").notNull(),
    ruleId: text("rule_id").notNull(),
    outcome: ruleOutcome("outcome").notNull(),
    reason: text("reason").notNull(),
    checkedAt: timestamp("checked_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique("one_result_per_rule").on(t.submissionId, t.ruleId)],
);

export const brokerEmails = pgTable(
  "broker_emails",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submissions.id),
    agentRunId: uuid("agent_run_id").references(() => agentRuns.id),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    status: emailStatus("status").notNull().default("draft"),
    approvedBy: text("approved_by").references(() => users.id),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt,
  },
  (t) => [
    // Rule 6: an email cannot be approved without a named person.
    check(
      "approved_by_a_person",
      sql`${t.status} = 'draft' or (${t.approvedBy} is not null and ${t.approvedAt} is not null)`,
    ),
  ],
);

// Append-only. Rule 1: a named person and a reason are always required.
export const decisions = pgTable(
  "decisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id),
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submissions.id),
    action: decisionAction("action").notNull(),
    reason: text("reason").notNull(),
    decidedBy: text("decided_by")
      .notNull()
      .references(() => users.id),
    decidedAs: role("decided_as").notNull(),
    // Who receives the file. Set only for a referral.
    referredTo: role("referred_to"),
    disagreedWithRecommendation: boolean("disagreed_with_recommendation")
      .notNull()
      .default(false),
    guideVersion: text("guide_version").notNull(),
    // A full copy of the facts at that moment, not links to them.
    snapshot: jsonb("snapshot").notNull(),
    createdAt,
  },
  (t) => [
    check("decision_has_reason", sql`trim(${t.reason}) <> ''`),
    check(
      "referral_has_receiver",
      sql`(${t.action} = 'refer') = (${t.referredTo} is not null)`,
    ),
  ],
);

// Append-only. No user means the system or an agent did it.
export const activityLog = pgTable("activity_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id),
  submissionId: uuid("submission_id").references(() => submissions.id),
  userId: text("user_id").references(() => users.id),
  action: text("action").notNull(),
  details: jsonb("details"),
  createdAt,
});

// The stand-in policy system. It is a separate system, so it does not link to
// our submissions: they store its record number instead.
export const policyRecords = pgTable("policy_records", {
  recordNumber: text("record_number").primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id),
  insured: text("insured").notNull(),
  business: text("business").notNull(),
  // Whole US dollars.
  insuredValue: bigint("insured_value", { mode: "number" }).notNull(),
  claims: integer("claims").notNull(),
  startDate: date("start_date").notNull(),
  // Address and year built for every building.
  buildings: jsonb("buildings").notNull(),
  createdAt,
});
