import { and, desc, eq, inArray, ne } from 'drizzle-orm';
import { getDb, posts, postRevisions, postTags, tags } from '../db';
import { slugify } from './slug';

// Giờ nhập trong form là giờ Việt Nam (UTC+7, không có giờ mùa hè).
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export type PostFormValues = {
  title: string;
  slug: string;
  description: string;
  content: string;
  status: 'draft' | 'published';
  publishedAt: string; // định dạng của <input type="datetime-local">
  tags: string;
};

export type PostInput = {
  title: string;
  slug: string;
  description: string;
  content: string;
  status: 'draft' | 'published';
  publishedAt: Date | null;
  tags: string[];
};

export const emptyValues = (): PostFormValues => ({
  title: '',
  slug: '',
  description: '',
  content: '',
  status: 'draft',
  publishedAt: '',
  tags: '',
});

const dateToInput = (d: Date | null) =>
  d ? new Date(d.getTime() + VN_OFFSET_MS).toISOString().slice(0, 16) : '';

const inputToDate = (s: string): Date | null => {
  if (!s) return null;
  const d = new Date(`${s}:00+07:00`);
  return Number.isNaN(d.getTime()) ? null : d;
};

export function parseForm(form: FormData): { values: PostFormValues; input?: PostInput; error?: string } {
  const text = (key: string) => String(form.get(key) ?? '').trim();
  const title = text('title');
  const slugRaw = text('slug');
  const description = text('description');
  const content = String(form.get('content') ?? '').replace(/\r\n/g, '\n').trim();
  const status = form.get('status') === 'published' ? 'published' : 'draft';
  const publishedRaw = text('published_at');
  const tagsRaw = text('tags');

  const values: PostFormValues = { title, slug: slugRaw, description, content, status, publishedAt: publishedRaw, tags: tagsRaw };
  const fail = (error: string) => ({ values, error });

  if (!title) return fail('Vui lòng nhập tiêu đề.');
  if (title.length > 200) return fail('Tiêu đề tối đa 200 ký tự.');
  const slug = slugify(slugRaw || title);
  if (!slug) return fail('Không tạo được slug. Hãy nhập slug gồm chữ thường, số và dấu gạch ngang.');
  if (description.length > 300) return fail('Mô tả tối đa 300 ký tự.');
  if (content.length > 200_000) return fail('Nội dung quá dài.');
  if (status === 'published' && !content) return fail('Bài đăng cần có nội dung.');
  const publishedAt = inputToDate(publishedRaw);
  if (publishedRaw && !publishedAt) return fail('Ngày giờ đăng không hợp lệ.');

  const tagNames = [...new Set(tagsRaw.split(',').map((t) => t.trim()).filter(Boolean))];
  if (tagNames.length > 10) return fail('Tối đa 10 tag cho mỗi bài.');
  if (tagNames.some((t) => t.length > 40)) return fail('Mỗi tag tối đa 40 ký tự.');

  return { values, input: { title, slug, description, content, status, publishedAt, tags: tagNames } };
}

export async function listAllPosts() {
  return getDb()
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      status: posts.status,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
    })
    .from(posts)
    .orderBy(desc(posts.updatedAt));
}

export async function getPostForEdit(id: number) {
  const db = getDb();
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!post) return null;
  const tagRows = await db
    .select({ name: tags.name })
    .from(postTags)
    .innerJoin(tags, eq(postTags.tagId, tags.id))
    .where(eq(postTags.postId, id));
  const values: PostFormValues = {
    title: post.title,
    slug: post.slug,
    description: post.description,
    content: post.content,
    status: post.status,
    publishedAt: dateToInput(post.publishedAt),
    tags: tagRows.map((t) => t.name).join(', '),
  };
  return { post, values };
}

export async function slugTaken(slug: string, exceptId?: number): Promise<boolean> {
  const rows = await getDb()
    .select({ id: posts.id })
    .from(posts)
    .where(exceptId ? and(eq(posts.slug, slug), ne(posts.id, exceptId)) : eq(posts.slug, slug))
    .limit(1);
  return rows.length > 0;
}

async function setTags(postId: number, names: string[]) {
  const db = getDb();
  const items = names.map((name) => ({ name, slug: slugify(name) })).filter((t) => t.slug);
  if (items.length) {
    await db.insert(tags).values(items).onConflictDoNothing({ target: tags.slug });
  }
  const rows = items.length
    ? await db.select({ id: tags.id }).from(tags).where(inArray(tags.slug, items.map((t) => t.slug)))
    : [];
  await db.delete(postTags).where(eq(postTags.postId, postId));
  if (rows.length) {
    await db.insert(postTags).values(rows.map((r) => ({ postId, tagId: r.id })));
  }
}

export async function createPost(input: PostInput): Promise<number> {
  const db = getDb();
  const publishedAt = input.status === 'published' ? (input.publishedAt ?? new Date()) : input.publishedAt;
  const [row] = await db
    .insert(posts)
    .values({
      slug: input.slug,
      title: input.title,
      description: input.description,
      content: input.content,
      status: input.status,
      publishedAt,
    })
    .returning({ id: posts.id });
  await setTags(row.id, input.tags);
  return row.id;
}

export async function updatePost(id: number, input: PostInput): Promise<boolean> {
  const db = getDb();
  const [current] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!current) return false;

  // Lưu bản cũ vào lịch sử nếu nội dung thay đổi
  if (
    current.title !== input.title ||
    current.description !== input.description ||
    current.content !== input.content
  ) {
    await db.insert(postRevisions).values({
      postId: id,
      title: current.title,
      description: current.description,
      content: current.content,
    });
  }

  let publishedAt = input.publishedAt;
  if (input.status === 'published' && !publishedAt) publishedAt = current.publishedAt ?? new Date();

  await db
    .update(posts)
    .set({
      slug: input.slug,
      title: input.title,
      description: input.description,
      content: input.content,
      status: input.status,
      publishedAt,
      updatedAt: new Date(),
    })
    .where(eq(posts.id, id));
  await setTags(id, input.tags);
  return true;
}

export async function deletePost(id: number) {
  await getDb().delete(posts).where(eq(posts.id, id));
}
