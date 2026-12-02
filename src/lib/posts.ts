import { and, desc, eq, lte } from 'drizzle-orm';
import { getDb, posts, tags, postTags } from '../db';

// Chỉ lấy bài đã đăng và đã đến giờ đăng (published_at <= bây giờ).
export async function getPublishedPosts(limit = 50) {
  const db = getDb();
  return db
    .select()
    .from(posts)
    .where(and(eq(posts.status, 'published'), lte(posts.publishedAt, new Date())))
    .orderBy(desc(posts.publishedAt))
    .limit(limit);
}

export async function getPostBySlug(slug: string) {
  const db = getDb();
  const [post] = await db
    .select()
    .from(posts)
    .where(and(eq(posts.slug, slug), eq(posts.status, 'published'), lte(posts.publishedAt, new Date())))
    .limit(1);
  if (!post) return null;

  const postTagList = await db
    .select({ slug: tags.slug, name: tags.name })
    .from(postTags)
    .innerJoin(tags, eq(postTags.tagId, tags.id))
    .where(eq(postTags.postId, post.id));

  return { post, tags: postTagList };
}
