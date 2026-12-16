DROP INDEX `images_status_copies`;--> statement-breakpoint
CREATE INDEX `images_status_copies_created` ON `images` (`status`,`copy_count`,`created_at`);