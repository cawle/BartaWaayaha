DROP TABLE IF EXISTS `analytics_events`;
DROP TABLE IF EXISTS `revisions`;
DROP TABLE IF EXISTS `comments`;
DROP TABLE IF EXISTS `post_tags`;
DROP TABLE IF EXISTS `post_translations`;
DROP TABLE IF EXISTS `posts`;
DROP TABLE IF EXISTS `category_translations`;
DROP TABLE IF EXISTS `menu_items`;
DROP TABLE IF EXISTS `menus`;
DROP TABLE IF EXISTS `page_translations`;
DROP TABLE IF EXISTS `pages`;
DROP TABLE IF EXISTS `reusable_sections`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `tag_translations`;
DROP TABLE IF EXISTS `tags`;

CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`parent_id` text,
	`image_media_id` text,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`color` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`parent_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`image_media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE set null
);
CREATE UNIQUE INDEX `categories_slug_unique_idx` ON `categories` (`slug`);
CREATE INDEX `categories_parent_id_idx` ON `categories` (`parent_id`);
CREATE INDEX `categories_sort_order_idx` ON `categories` (`sort_order`);

CREATE TABLE `tags` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
CREATE UNIQUE INDEX `tags_slug_unique_idx` ON `tags` (`slug`);

CREATE TABLE `posts` (
	`id` text PRIMARY KEY NOT NULL,
	`author_id` text,
	`primary_category_id` text,
	`featured_media_id` text,
	`title` text NOT NULL,
	`slug` text NOT NULL,
	`excerpt` text DEFAULT '' NOT NULL,
	`content_json` text NOT NULL,
	`word_count` integer DEFAULT 0 NOT NULL,
	`reading_time_minutes` integer DEFAULT 1 NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`published_at` integer,
	`scheduled_for` integer,
	`is_featured` integer DEFAULT false NOT NULL,
	`is_editors_pick` integer DEFAULT false NOT NULL,
	`allow_comments` integer DEFAULT true NOT NULL,
	`view_count` integer DEFAULT 0 NOT NULL,
	`seo_title` text,
	`seo_description` text,
	`canonical_url` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`author_id`) REFERENCES `admins`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`primary_category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`featured_media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "posts_view_count_non_negative_chk" CHECK("posts"."view_count" >= 0),
	CONSTRAINT "posts_word_count_non_negative_chk" CHECK("posts"."word_count" >= 0),
	CONSTRAINT "posts_reading_time_positive_chk" CHECK("posts"."reading_time_minutes" >= 1)
);
CREATE UNIQUE INDEX `posts_slug_unique_idx` ON `posts` (`slug`);
CREATE INDEX `posts_author_id_idx` ON `posts` (`author_id`);
CREATE INDEX `posts_primary_category_id_idx` ON `posts` (`primary_category_id`);
CREATE INDEX `posts_status_published_idx` ON `posts` (`status`,`published_at`);
CREATE INDEX `posts_is_featured_idx` ON `posts` (`is_featured`);
CREATE INDEX `posts_is_editors_pick_idx` ON `posts` (`is_editors_pick`);
CREATE INDEX `posts_created_at_idx` ON `posts` (`created_at`);

CREATE TABLE `post_tags` (
	`post_id` text NOT NULL,
	`tag_id` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`post_id`, `tag_id`),
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade
);
CREATE INDEX `post_tags_tag_id_idx` ON `post_tags` (`tag_id`);

CREATE TABLE `comments` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`parent_id` text,
	`author_name` text NOT NULL,
	`author_email` text NOT NULL,
	`body` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`ip_hash` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`parent_id`) REFERENCES `comments`(`id`) ON UPDATE no action ON DELETE cascade
);
CREATE INDEX `comments_post_status_idx` ON `comments` (`post_id`,`status`);
CREATE INDEX `comments_status_created_idx` ON `comments` (`status`,`created_at`);
CREATE INDEX `comments_parent_id_idx` ON `comments` (`parent_id`);

CREATE TABLE `revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`version_number` integer NOT NULL,
	`title` text NOT NULL,
	`snapshot_json` text NOT NULL,
	`change_summary` text,
	`created_by_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`created_by_id`) REFERENCES `admins`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "revisions_version_positive_chk" CHECK("revisions"."version_number" >= 1)
);
CREATE UNIQUE INDEX `revisions_entity_version_unique_idx` ON `revisions` (`entity_type`,`entity_id`,`version_number`);
CREATE INDEX `revisions_entity_created_idx` ON `revisions` (`entity_type`,`entity_id`,`created_at`);

CREATE TABLE `analytics_events` (
	`id` text PRIMARY KEY NOT NULL,
	`event_type` text NOT NULL,
	`path` text NOT NULL,
	`post_id` text,
	`referrer` text,
	`country` text,
	`device_type` text DEFAULT 'unknown' NOT NULL,
	`metadata_json` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE set null
);
CREATE INDEX `analytics_events_type_created_idx` ON `analytics_events` (`event_type`,`created_at`);
CREATE INDEX `analytics_events_post_id_idx` ON `analytics_events` (`post_id`);
