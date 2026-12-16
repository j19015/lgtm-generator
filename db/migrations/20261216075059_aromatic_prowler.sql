-- void:allow-destructive
-- 消すのは索引だけで、データは消えない（同じ列で始まる新しい索引に置き換える）
DROP INDEX `images_status_copies`;--> statement-breakpoint
CREATE INDEX `images_status_copies_created` ON `images` (`status`,`copy_count`,`created_at`);