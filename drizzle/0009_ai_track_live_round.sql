CREATE TYPE "public"."challenge_mode" AS ENUM('solo', 'ai_allowed');--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "live_challenge_id" uuid;--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "live_requested_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "challenges" ADD COLUMN "mode" "challenge_mode" DEFAULT 'solo' NOT NULL;--> statement-breakpoint
ALTER TABLE "challenges" ADD COLUMN "answer_key" text;--> statement-breakpoint
ALTER TABLE "challenges" ADD COLUMN "live_for_user_id" uuid;--> statement-breakpoint
ALTER TABLE "skill_scores" ADD COLUMN "mode" "challenge_mode" DEFAULT 'solo' NOT NULL;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_live_challenge_id_challenges_id_fk" FOREIGN KEY ("live_challenge_id") REFERENCES "public"."challenges"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_live_for_user_id_users_id_fk" FOREIGN KEY ("live_for_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "challenges_live_for_user_idx" ON "challenges" USING btree ("live_for_user_id");