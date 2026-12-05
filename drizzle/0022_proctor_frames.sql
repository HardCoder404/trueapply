CREATE TABLE "proctor_frames" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"taken_at" timestamp with time zone DEFAULT now() NOT NULL,
	"motion" smallint NOT NULL,
	"image" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "proctor_frames" ADD CONSTRAINT "proctor_frames_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "proctor_frames_submission_idx" ON "proctor_frames" USING btree ("submission_id","taken_at");