import { relations, sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const ADMIN_ROLES = ["super_admin", "admin", "editor", "author", "moderator"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const POST_STATUSES = ["draft", "scheduled", "published", "archived"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export const COMMENT_STATUSES = ["pending", "approved", "spam", "rejected"] as const;
export type CommentStatus = (typeof COMMENT_STATUSES)[number];

export const REVISION_ENTITY_TYPES = ["post"] as const;
export type RevisionEntityType = (typeof REVISION_ENTITY_TYPES)[number];

export const ANALYTICS_EVENT_TYPES = ["page_view", "post_view", "search"] as const;
export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[number];

export const DEVICE_TYPES = ["desktop", "tablet", "mobile", "unknown"] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];

const uuidPrimaryKey = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const timestampColumns = {
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
};

// 1. admins
export const admins = sqliteTable(
  "admins",
  {
    id: uuidPrimaryKey(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: ADMIN_ROLES }).notNull().default("admin"),
    avatarMediaId: text("avatar_media_id").references((): AnySQLiteColumn => media.id, {
      onDelete: "set null",
    }),
    bio: text("bio"),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    lastLoginAt: integer("last_login_at", { mode: "timestamp_ms" }),
    failedLoginAttempts: integer("failed_login_attempts").notNull().default(0),
    lockedUntil: integer("locked_until", { mode: "timestamp_ms" }),
    ...timestampColumns,
  },
  (table) => [
    uniqueIndex("admins_email_unique_idx").on(table.email),
    index("admins_is_active_idx").on(table.isActive),
  ]
);

// 2. sessions
export const sessions = sqliteTable(
  "sessions",
  {
    id: uuidPrimaryKey(),
    adminId: text("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    revokedAt: integer("revoked_at", { mode: "timestamp_ms" }),
    ...timestampColumns,
  },
  (table) => [
    uniqueIndex("sessions_token_hash_unique_idx").on(table.tokenHash),
    index("sessions_admin_id_idx").on(table.adminId),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ]
);

// 3. media (metadata in D1; binary stored in Cloudflare R2)
export const media = sqliteTable(
  "media",
  {
    id: uuidPrimaryKey(),
    objectKey: text("object_key").notNull(),
    url: text("url").notNull(),
    filename: text("filename").notNull(),
    originalFilename: text("original_filename").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    width: integer("width"),
    height: integer("height"),
    folder: text("folder").notNull().default("general"),
    altText: text("alt_text").notNull().default(""),
    caption: text("caption").notNull().default(""),
    uploadedById: text("uploaded_by_id").references((): AnySQLiteColumn => admins.id, {
      onDelete: "set null",
    }),
    ...timestampColumns,
  },
  (table) => [
    uniqueIndex("media_object_key_unique_idx").on(table.objectKey),
    index("media_folder_idx").on(table.folder),
    index("media_mime_type_idx").on(table.mimeType),
    index("media_created_at_idx").on(table.createdAt),
    check("media_size_bytes_positive_chk", sql`${table.sizeBytes} >= 0`),
  ]
);

// 4. categories (English-only)
export const categories = sqliteTable(
  "categories",
  {
    id: uuidPrimaryKey(),
    parentId: text("parent_id").references((): AnySQLiteColumn => categories.id, {
      onDelete: "set null",
    }),
    imageMediaId: text("image_media_id").references(() => media.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    color: text("color"),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestampColumns,
  },
  (table) => [
    uniqueIndex("categories_slug_unique_idx").on(table.slug),
    index("categories_parent_id_idx").on(table.parentId),
    index("categories_sort_order_idx").on(table.sortOrder),
  ]
);

// 5. tags (English-only)
export const tags = sqliteTable(
  "tags",
  {
    id: uuidPrimaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    ...timestampColumns,
  },
  (table) => [uniqueIndex("tags_slug_unique_idx").on(table.slug)]
);

// 6. posts (English-only articles)
export const posts = sqliteTable(
  "posts",
  {
    id: uuidPrimaryKey(),
    authorId: text("author_id").references(() => admins.id, { onDelete: "set null" }),
    primaryCategoryId: text("primary_category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    featuredMediaId: text("featured_media_id").references(() => media.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    contentJson: text("content_json").notNull(),
    wordCount: integer("word_count").notNull().default(0),
    readingTimeMinutes: integer("reading_time_minutes").notNull().default(1),
    status: text("status", { enum: POST_STATUSES }).notNull().default("draft"),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    scheduledFor: integer("scheduled_for", { mode: "timestamp_ms" }),
    isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
    isEditorsPick: integer("is_editors_pick", { mode: "boolean" }).notNull().default(false),
    allowComments: integer("allow_comments", { mode: "boolean" }).notNull().default(true),
    viewCount: integer("view_count").notNull().default(0),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    canonicalUrl: text("canonical_url"),
    ...timestampColumns,
  },
  (table) => [
    uniqueIndex("posts_slug_unique_idx").on(table.slug),
    index("posts_author_id_idx").on(table.authorId),
    index("posts_primary_category_id_idx").on(table.primaryCategoryId),
    index("posts_status_published_idx").on(table.status, table.publishedAt),
    index("posts_is_featured_idx").on(table.isFeatured),
    index("posts_is_editors_pick_idx").on(table.isEditorsPick),
    index("posts_created_at_idx").on(table.createdAt),
    check("posts_view_count_non_negative_chk", sql`${table.viewCount} >= 0`),
    check("posts_word_count_non_negative_chk", sql`${table.wordCount} >= 0`),
    check("posts_reading_time_positive_chk", sql`${table.readingTimeMinutes} >= 1`),
  ]
);

// 7. post_tags
export const postTags = sqliteTable(
  "post_tags",
  {
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    tagId: text("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    primaryKey({ columns: [table.postId, table.tagId] }),
    index("post_tags_tag_id_idx").on(table.tagId),
  ]
);

// 8. site_settings
export const siteSettings = sqliteTable(
  "site_settings",
  {
    id: uuidPrimaryKey(),
    key: text("key").notNull(),
    valueJson: text("value_json").notNull(),
    updatedById: text("updated_by_id").references(() => admins.id, { onDelete: "set null" }),
    ...timestampColumns,
  },
  (table) => [uniqueIndex("site_settings_key_unique_idx").on(table.key)]
);

// 9. comments
export const comments = sqliteTable(
  "comments",
  {
    id: uuidPrimaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    parentId: text("parent_id").references((): AnySQLiteColumn => comments.id, {
      onDelete: "cascade",
    }),
    authorName: text("author_name").notNull(),
    authorEmail: text("author_email").notNull(),
    body: text("body").notNull(),
    status: text("status", { enum: COMMENT_STATUSES }).notNull().default("pending"),
    ipHash: text("ip_hash"),
    ...timestampColumns,
  },
  (table) => [
    index("comments_post_status_idx").on(table.postId, table.status),
    index("comments_status_created_idx").on(table.status, table.createdAt),
    index("comments_parent_id_idx").on(table.parentId),
  ]
);

// 10. revisions
export const revisions = sqliteTable(
  "revisions",
  {
    id: uuidPrimaryKey(),
    entityType: text("entity_type", { enum: REVISION_ENTITY_TYPES }).notNull(),
    entityId: text("entity_id").notNull(),
    versionNumber: integer("version_number").notNull(),
    title: text("title").notNull(),
    snapshotJson: text("snapshot_json").notNull(),
    changeSummary: text("change_summary"),
    createdById: text("created_by_id").references(() => admins.id, { onDelete: "set null" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("revisions_entity_version_unique_idx").on(
      table.entityType,
      table.entityId,
      table.versionNumber
    ),
    index("revisions_entity_created_idx").on(table.entityType, table.entityId, table.createdAt),
    check("revisions_version_positive_chk", sql`${table.versionNumber} >= 1`),
  ]
);

// 11. analytics_events
export const analyticsEvents = sqliteTable(
  "analytics_events",
  {
    id: uuidPrimaryKey(),
    eventType: text("event_type", { enum: ANALYTICS_EVENT_TYPES }).notNull(),
    path: text("path").notNull(),
    postId: text("post_id").references(() => posts.id, { onDelete: "set null" }),
    referrer: text("referrer"),
    country: text("country"),
    deviceType: text("device_type", { enum: DEVICE_TYPES }).notNull().default("unknown"),
    metadataJson: text("metadata_json"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("analytics_events_type_created_idx").on(table.eventType, table.createdAt),
    index("analytics_events_post_id_idx").on(table.postId),
  ]
);

// 12. activity_logs
export const activityLogs = sqliteTable(
  "activity_logs",
  {
    id: uuidPrimaryKey(),
    adminId: text("admin_id").references(() => admins.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    summary: text("summary").notNull(),
    metadataJson: text("metadata_json"),
    ipAddress: text("ip_address"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("activity_logs_admin_created_idx").on(table.adminId, table.createdAt),
    index("activity_logs_created_at_idx").on(table.createdAt),
  ]
);

// 13. login_rate_limits
export const loginRateLimits = sqliteTable(
  "login_rate_limits",
  {
    id: uuidPrimaryKey(),
    rateKey: text("rate_key").notNull(),
    attempts: integer("attempts").notNull().default(0),
    windowStartedAt: integer("window_started_at", { mode: "timestamp_ms" }).notNull(),
    lockedUntil: integer("locked_until", { mode: "timestamp_ms" }),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdateFn(() => new Date()),
  },
  (table) => [uniqueIndex("login_rate_limits_key_unique_idx").on(table.rateKey)]
);

// Drizzle Relations
export const adminsRelations = relations(admins, ({ many, one }) => ({
  sessions: many(sessions),
  posts: many(posts),
  uploadedMedia: many(media),
  avatarMedia: one(media, {
    fields: [admins.avatarMediaId],
    references: [media.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  admin: one(admins, {
    fields: [sessions.adminId],
    references: [admins.id],
  }),
}));

export const mediaRelations = relations(media, ({ one }) => ({
  uploadedBy: one(admins, {
    fields: [media.uploadedById],
    references: [admins.id],
  }),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: "category_hierarchy",
  }),
  children: many(categories, { relationName: "category_hierarchy" }),
  posts: many(posts),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  postTags: many(postTags),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  author: one(admins, {
    fields: [posts.authorId],
    references: [admins.id],
  }),
  primaryCategory: one(categories, {
    fields: [posts.primaryCategoryId],
    references: [categories.id],
  }),
  featuredMedia: one(media, {
    fields: [posts.featuredMediaId],
    references: [media.id],
  }),
  postTags: many(postTags),
  comments: many(comments),
}));

export const postTagsRelations = relations(postTags, ({ one }) => ({
  post: one(posts, {
    fields: [postTags.postId],
    references: [posts.id],
  }),
  tag: one(tags, {
    fields: [postTags.tagId],
    references: [tags.id],
  }),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  post: one(posts, {
    fields: [comments.postId],
    references: [posts.id],
  }),
}));
