ALTER TABLE "seeker_profiles" ADD COLUMN "email_updates" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "email_invites" boolean DEFAULT true NOT NULL;