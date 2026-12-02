import { and, count, desc, eq, getTableColumns, lte } from 'drizzle-orm';
import { getDb, posts, tags, postTags } from '../db';

// Điều kiện "đang hiển thị công khai": đã đăng và đã đến giờ đăng.
const isLive = () => and(eq(posts.status, 'published'), lte(posts.publishedAt, new Date()));

export async function getPublishedPosts(limit = 50) {
  return getDb().select().from(posts).where(isLive()).orderBy(desc(posts.publishedAt)).limit(limit);
}

export async function getPostBySlug(slug: string) {
  const db = getDb();
  const [post] = await db
    .select()
    .from(posts)
    .where(and(eq(posts.slug, slug), isLive()))
    .limit(1);
  if (!post) return null;

  const postTagList = await db
    .select({ slug: tags.slug, name: tags.name })
    .from(postTags)
    .innerJoin(tags, eq(postTags.tagId, tags.id))
    .where(eq(postTags.postId, post.id));

  return { post, tags: postTagList };
}

export async function getTagBySlug(slug: string) {
  const [tag] = await getDb().select().from(tags).where(eq(tags.slug, slug)).limit(1);
  return tag ?? null;
}

export async function getPublishedPostsByTag(tagId: number) {
  return getDb()
    .select(getTableColumns(posts))
    .from(posts)
    .innerJoin(postTags, eq(postTags.postId, posts.id))
    .where(and(eq(postTags.tagId, tagId), isLive()))
    .orderBy(desc(posts.publishedAt));
}

// Các tag có ít nhất một bài đang hiển thị, kèm số bài.
export async function getTagsWithCounts() {
  const rows = await getDb()
    .select({ slug: tags.slug, name: tags.name, n: count() })
    .from(tags)
    .innerJoin(postTags, eq(postTags.tagId, tags.id))
    .innerJoin(posts, eq(posts.id, postTags.postId))
    .where(isLive())
    .groupBy(tags.id);
  return rows.sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'vi'));
}
