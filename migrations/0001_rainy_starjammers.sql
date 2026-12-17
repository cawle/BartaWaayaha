CREATE TABLE `activity_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`admin_id` text,
	`action` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text,
	`summary` text NOT NULL,
	`metadata_json` text,
	`ip_address` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`admin_id`) REFERENCES `admins`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `activity_logs_admin_created_idx` ON `activity_logs` (`admin_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `activity_logs_created_at_idx` ON `activity_logs` (`created_at`);--> statement-breakpoint
CREATE TABLE `login_rate_limits` (
	`id` text PRIMARY KEY NOT NULL,
	`rate_key` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`window_started_at` integer NOT NULL,
	`locked_until` integer,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `login_rate_limits_key_unique_idx` ON `login_rate_limits` (`rate_key`);--> statement-breakpoint
CREATE TABLE `reusable_sections` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`category` text DEFAULT 'general' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`section_json` text NOT NULL,
	`created_by_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`created_by_id`) REFERENCES `admins`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `reusable_sections_category_idx` ON `reusable_sections` (`category`);--> statement-breakpoint
ALTER TABLE `categories` ADD `image_media_id` text REFERENCES media(id);--> statement-breakpoint
ALTER TABLE `page_translations` ADD `scheduled_for` integer;--> statement-breakpoint
ALTER TABLE `pages` ADD `featured_media_id` text REFERENCES media(id);--> statement-breakpoint
ALTER TABLE `pages` ADD `visibility` text DEFAULT 'public' NOT NULL;