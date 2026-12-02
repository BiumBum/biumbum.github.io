import { and, desc, eq } from 'drizzle-orm';
import { getDb, posts, postRevisions } from '../db';

// Danh sách bản cũ của một bài, mới nhất trước.
export async function listRevisions(postId: number, limit = 30) {
  return getDb()
    .select({ id: postRevisions.id, title: postRevisions.title, createdAt: postRevisions.createdAt })
    .from(postRevisions)
    .where(eq(postRevisions.postId, postId))
    .orderBy(desc(postRevisions.id))
    .limit(limit);
}

export async function getRevision(postId: number, revId: number) {
  const db = getDb();
  const [revision] = await db
    .select()
    .from(postRevisions)
    .where(and(eq(postRevisions.id, revId), eq(postRevisions.postId, postId)))
    .limit(1);
  if (!revision) return null;
  const [post] = await db
    .select({ id: posts.id, title: posts.title })
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);
  return post ? { revision, post } : null;
}

// Khôi phục tiêu đề, mô tả và nội dung từ một bản cũ.
// Bản hiện tại được lưu lại vào lịch sử trước, nên khôi phục nhầm vẫn quay lại được.
// Slug, trạng thái, ngày đăng và tag giữ nguyên.
export async function restoreRevision(postId: number, revId: number): Promise<boolean> {
  const db = getDb();
  const [revision] = await db
    .select()
    .from(postRevisions)
    .where(and(eq(postRevisions.id, revId), eq(postRevisions.postId, postId)))
    .limit(1);
  const [current] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
  if (!revision || !current) return false;

  await db.insert(postRevisions).values({
    postId,
    title: current.title,
    description: current.description,
    content: current.content,
  });
  await db
    .update(posts)
    .set({
      title: revision.title,
      description: revision.description,
      content: revision.content,
      updatedAt: new Date(),
    })
    .where(eq(posts.id, postId));
  return true;
}
