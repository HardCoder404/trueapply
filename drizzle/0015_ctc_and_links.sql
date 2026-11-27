ALTER TABLE "seeker_profiles" ADD COLUMN "x_url" text;--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "links" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "current_ctc" integer;--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "expected_ctc" integer;--> statement-breakpoint
UPDATE "seeker_profiles" SET "expected_ctc" = "expected_lakhs" * 100000 WHERE "expected_lakhs" IS NOT NULL;
