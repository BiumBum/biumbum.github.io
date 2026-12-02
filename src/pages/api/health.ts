import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

export const GET: APIRoute = async () => {
  const row = await env.DB.prepare("SELECT 1 AS ok, datetime('now') AS now").first();
  return Response.json({ db: 'ok', ...row });
};