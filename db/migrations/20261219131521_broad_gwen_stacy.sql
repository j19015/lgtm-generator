CREATE TABLE `copy_sources` (
	`day` text NOT NULL,
	`source` text NOT NULL,
	`copies` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `copy_sources_day_source` ON `copy_sources` (`day`,`source`);