CREATE TABLE `copy_weeks` (
	`week` text NOT NULL,
	`image_id` text NOT NULL,
	`copies` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `copy_weeks_week_image` ON `copy_weeks` (`week`,`image_id`);--> statement-breakpoint
CREATE INDEX `copy_weeks_week_copies` ON `copy_weeks` (`week`,`copies`,`image_id`);--> statement-breakpoint
-- 最初の週（2026-12-14〜12-20）の分を、コピーの印（copy_marks）から埋める。印は数えたコピー 1 回につき 1 行なので、行の数がそのままコピー数になる。
-- 印は 12-16 に入れた（20261216011820_neat_umar.sql）ので、埋まるのはその後の分だけ。12-14〜15 のコピーは累計（images.copy_count）にしか無い
INSERT INTO `copy_weeks` (`week`, `image_id`, `copies`)
SELECT '2026-12-14', `image_id`, count(*) FROM `copy_marks` WHERE `day` BETWEEN '2026-12-14' AND '2026-12-20' GROUP BY `image_id`;
