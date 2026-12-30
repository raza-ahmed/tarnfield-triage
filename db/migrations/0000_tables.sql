CREATE TYPE "public"."agent" AS ENUM('reader', 'checker', 'case_writer', 'broker_email');--> statement-breakpoint
CREATE TYPE "public"."decision_action" AS ENUM('quote', 'decline', 'refer');--> statement-breakpoint
CREATE TYPE "public"."document_kind" AS ENUM('email', 'pdf', 'xlsx');--> statement-breakpoint
CREATE TYPE "public"."duplicate_status" AS ENUM('possible', 'duplicate', 'not_duplicate');--> statement-breakpoint
CREATE TYPE "public"."email_status" AS ENUM('draft', 'approved');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('assistant', 'underwriter', 'senior_underwriter', 'chief_underwriting_officer', 'compliance');--> statement-breakpoint
CREATE TYPE "public"."rule_outcome" AS ENUM('pass', 'refer', 'cannot_check');--> statement-breakpoint
CREATE TYPE "public"."value_status" AS ENUM('found', 'check_this', 'missing');--> statement-breakpoint
CREATE TYPE "public"."waiting_on" AS ENUM('assistant', 'broker', 'underwriter', 'senior_underwriter', 'chief_underwriting_officer');--> statement-breakpoint
CREATE TABLE "activity_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"submission_id" uuid,
	"user_id" text,
	"action" text NOT NULL,
	"details" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "agent_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"agent" "agent" NOT NULL,
	"model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"is_live" boolean NOT NULL,
	"input_documents" jsonb NOT NULL,
	"output" jsonb,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "broker_emails" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"agent_run_id" uuid,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"status" "email_status" DEFAULT 'draft' NOT NULL,
	"approved_by" text,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "approved_by_a_person" CHECK ("broker_emails"."status" = 'draft' or ("broker_emails"."approved_by" is not null and "broker_emails"."approved_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "corrections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"value_id" uuid NOT NULL,
	"new_value" text NOT NULL,
	"note" text NOT NULL,
	"corrected_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "correction_has_note" CHECK (trim("corrections"."note") <> '')
);
--> statement-breakpoint
CREATE TABLE "decisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"submission_id" uuid NOT NULL,
	"action" "decision_action" NOT NULL,
	"reason" text NOT NULL,
	"decided_by" text NOT NULL,
	"decided_as" "role" NOT NULL,
	"referred_to" "role",
	"disagreed_with_recommendation" boolean DEFAULT false NOT NULL,
	"guide_version" text NOT NULL,
	"snapshot" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "decision_has_reason" CHECK (trim("decisions"."reason") <> ''),
	CONSTRAINT "referral_has_receiver" CHECK (("decisions"."action" = 'refer') = ("decisions"."referred_to" is not null))
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"kind" "document_kind" NOT NULL,
	"file_name" text NOT NULL,
	"path" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "extracted_values" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"agent_run_id" uuid NOT NULL,
	"field" text NOT NULL,
	"building" integer,
	"value" text,
	"status" "value_status" NOT NULL,
	"document_id" uuid,
	"page" integer,
	"cell" text,
	"snippet" text,
	"confirmed_by" text,
	"confirmed_at" timestamp with time zone,
	CONSTRAINT "one_value_per_field" UNIQUE NULLS NOT DISTINCT("agent_run_id","field","building"),
	CONSTRAINT "value_has_source_or_is_missing" CHECK (("extracted_values"."status" = 'missing' and "extracted_values"."value" is null)
        or ("extracted_values"."status" <> 'missing' and "extracted_values"."value" is not null
          and "extracted_values"."document_id" is not null
          and ("extracted_values"."page" is not null or "extracted_values"."cell" is not null)))
);
--> statement-breakpoint
CREATE TABLE "policy_records" (
	"record_number" text PRIMARY KEY NOT NULL,
	"workspace_id" uuid NOT NULL,
	"insured" text NOT NULL,
	"business" text NOT NULL,
	"insured_value" bigint NOT NULL,
	"claims" integer NOT NULL,
	"start_date" date NOT NULL,
	"buildings" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rule_results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"guide_version" text NOT NULL,
	"rule_id" text NOT NULL,
	"outcome" "rule_outcome" NOT NULL,
	"reason" text NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "one_result_per_rule" UNIQUE("submission_id","rule_id")
);
--> statement-breakpoint
CREATE TABLE "submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"broker" text NOT NULL,
	"email_from" text NOT NULL,
	"email_subject" text NOT NULL,
	"email_body" text NOT NULL,
	"received_at" timestamp with time zone NOT NULL,
	"waiting_on" "waiting_on",
	"waiting_since" timestamp with time zone NOT NULL,
	"duplicate_status" "duplicate_status",
	"duplicate_of_id" uuid,
	"policy_record_number" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"role" "role" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visitor_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_runs" ADD CONSTRAINT "agent_runs_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broker_emails" ADD CONSTRAINT "broker_emails_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broker_emails" ADD CONSTRAINT "broker_emails_agent_run_id_agent_runs_id_fk" FOREIGN KEY ("agent_run_id") REFERENCES "public"."agent_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broker_emails" ADD CONSTRAINT "broker_emails_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "corrections" ADD CONSTRAINT "corrections_value_id_extracted_values_id_fk" FOREIGN KEY ("value_id") REFERENCES "public"."extracted_values"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "corrections" ADD CONSTRAINT "corrections_corrected_by_users_id_fk" FOREIGN KEY ("corrected_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_decided_by_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "extracted_values" ADD CONSTRAINT "extracted_values_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "extracted_values" ADD CONSTRAINT "extracted_values_agent_run_id_agent_runs_id_fk" FOREIGN KEY ("agent_run_id") REFERENCES "public"."agent_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "extracted_values" ADD CONSTRAINT "extracted_values_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "extracted_values" ADD CONSTRAINT "extracted_values_confirmed_by_users_id_fk" FOREIGN KEY ("confirmed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "policy_records" ADD CONSTRAINT "policy_records_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rule_results" ADD CONSTRAINT "rule_results_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_duplicate_of_id_submissions_id_fk" FOREIGN KEY ("duplicate_of_id") REFERENCES "public"."submissions"("id") ON DELETE no action ON UPDATE no action;