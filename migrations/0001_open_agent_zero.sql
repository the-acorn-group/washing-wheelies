CREATE TABLE `booking_drafts` (
	`token` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`email` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	`expires_at` integer NOT NULL
);
