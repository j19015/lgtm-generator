CREATE TABLE `image_tags` (
	`tag` text NOT NULL,
	`image_id` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `image_tags_tag_image` ON `image_tags` (`tag`,`image_id`);--> statement-breakpoint
CREATE INDEX `image_tags_image` ON `image_tags` (`image_id`);--> statement-breakpoint
ALTER TABLE `images` ADD `tags` text;--> statement-breakpoint
CREATE INDEX `images_tags_pending` ON `images` (`created_at`) WHERE tags IS NULL;