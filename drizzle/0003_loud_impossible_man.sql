ALTER TABLE "customers" ADD COLUMN "draft_url" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "abandoned_reminder_at" timestamp with time zone;