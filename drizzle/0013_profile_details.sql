CREATE TYPE "public"."notice_period" AS ENUM('immediate', '15-days', '30-days', '60-days', '90-days');--> statement-breakpoint
CREATE TYPE "public"."work_mode" AS ENUM('remote', 'hybrid', 'onsite', 'any');--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "current_position" text;--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "notice_period" "notice_period";--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "work_mode" "work_mode";--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "website_url" text;--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "github_url" text;--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "linkedin_url" text;--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "seeker_profiles" ADD COLUMN "expected_lakhs" integer;