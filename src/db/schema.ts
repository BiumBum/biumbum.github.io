import { sqliteTable, text, integer, index, primaryKey } from 'drizzle-orm/sqlite-core';

// Bài viết
export const posts = sqliteTable(
  'posts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    content: text('content').notNull().default(''), // Markdown
    status: text('status', { enum: ['draft', 'published'] }).notNull().default('draft'),
    coverImage: text('cover_image'),
    publishedAt: integer('published_at', { mode: 'timestamp' }),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  },
  (t) => [index('posts_status_published_idx').on(t.status, t.publishedAt)],
);

// Lịch sử sửa bài: mỗi lần sửa lưu lại bản cũ để có thể khôi phục
export const postRevisions = sqliteTable(
  'post_revisions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    postId: integer('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    content: text('content').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  },
  (t) => [index('revisions_post_idx').on(t.postId, t.createdAt)],
);

// Chủ đề (tag)
export const tags = sqliteTable('tags', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
});

// Liên kết nhiều-nhiều giữa bài viết và tag
export const postTags = sqliteTable(
  'post_tags',
  {
    postId: integer('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    tagId: integer('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.tagId] })],
);

// Phiên đăng nhập của admin.
// id là mã băm SHA-256 của token trong cookie, nên lộ database cũng không lộ token.
export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    githubId: integer('github_id').notNull(),
    login: text('login').notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  },
  (t) => [index('sessions_expires_idx').on(t.expiresAt)],
);

export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;
export type Tag = typeof tags.$inferSelect;
