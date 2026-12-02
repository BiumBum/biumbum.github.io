import type { APIRoute } from 'astro';
import { count } from 'drizzle-orm';
import { getDb, posts } from '../../db';

export const prerender = false;

export const GET: APIRoute = async () => {
  const db = getDb();
  const [row] = await db.select({ total: count() }).from(posts);
  return Response.json({ db: 'ok', posts: row.total });
};
