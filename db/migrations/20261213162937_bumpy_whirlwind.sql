CREATE TABLE `images` (
	`id` text PRIMARY KEY NOT NULL,
	`r2_key` text NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`bytes` integer NOT NULL,
	`caption` text NOT NULL,
	`source` text NOT NULL,
	`source_id` text,
	`source_title` text,
	`source_creator` text,
	`source_creator_url` text,
	`source_url` text,
	`license` text,
	`license_version` text,
	`license_url` text,
	`status` text DEFAULT 'published' NOT NULL,
	`copy_count` integer DEFAULT 0 NOT NULL,
	`report_count` integer DEFAULT 0 NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `images_status_created` ON `images` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `images_status_copies` ON `images` (`status`,`copy_count`);--> statement-breakpoint
CREATE INDEX `images_created_by` ON `images` (`created_by`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `images_source_caption` ON `images` (`source`,`source_id`,`caption`);--> statement-breakpoint
CREATE TABLE `reports` (
	`image_id` text NOT NULL,
	`reporter_hash` text NOT NULL,
	`reason` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reports_image_reporter` ON `reports` (`image_id`,`reporter_hash`);