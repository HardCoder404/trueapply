ALTER TYPE "public"."submission_status" ADD VALUE 'defending' BEFORE 'evaluated';--> statement-breakpoint
CREATE TABLE "submission_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"taken_at" timestamp with time zone DEFAULT now() NOT NULL,
	"chars" integer NOT NULL,
	"code" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "resume_url" text;--> statement-breakpoint
ALTER TABLE "submissions" ADD COLUMN "code_score" smallint;--> statement-breakpoint
ALTER TABLE "submissions" ADD COLUMN "authorship" smallint;--> statement-breakpoint
ALTER TABLE "submissions" ADD COLUMN "defense" jsonb;--> statement-breakpoint
ALTER TABLE "submission_snapshots" ADD CONSTRAINT "submission_snapshots_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "submission_snapshots_submission_idx" ON "submission_snapshots" USING btree ("submission_id","taken_at");--> statement-breakpoint
UPDATE "submissions" SET "code_score" = "score" WHERE "status" = 'evaluated' AND "code_score" IS NULL;
