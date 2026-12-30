import { pgTable, text, jsonb, timestamp, serial, boolean, integer } from 'drizzle-orm/pg-core';

/** One row per editable part of the site (hero, experience, faq, ...). `data` is live, `draft` is unpublished edits. */
export const content = pgTable('content', {
  key: text('key').primaryKey(),
  data: jsonb('data'),
  draft: jsonb('draft'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  updatedBy: text('updated_by'),
});

/** Past published versions, so any change can be rolled back from the dashboard. */
export const contentVersions = pgTable('content_versions', {
  id: serial('id').primaryKey(),
  key: text('key').notNull(),
  data: jsonb('data').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  createdBy: text('created_by'),
});

/** Contact-form inbox. */
export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  organization: text('organization').default('').notNull(),
  inquiryType: text('inquiry_type').notNull(),
  message: text('message').notNull(),
  read: boolean('read').default(false).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

/** Uploaded files (images, resume PDF, tool zips) stored in R2. */
export const media = pgTable('media', {
  id: serial('id').primaryKey(),
  objectKey: text('object_key').notNull().unique(),
  fileName: text('file_name').notNull(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  sha256: text('sha256'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
