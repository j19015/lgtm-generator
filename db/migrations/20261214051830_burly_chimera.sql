-- void:allow-destructive
-- Openverse 用の license_version を外す（本番のテーブルはまだ空）
ALTER TABLE `images` DROP COLUMN `license_version`;
