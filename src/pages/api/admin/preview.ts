import type { APIRoute } from 'astro';
import { renderMarkdown } from '../../../lib/markdown';

export const prerender = false;

// Xem trước Markdown. Middleware đã chặn người chưa đăng nhập (trả 401).
export const POST: APIRoute = async ({ request }) => {
  let content = '';
  try {
    const body = (await request.json()) as { content?: unknown };
    content = typeof body.content === 'string' ? body.content.slice(0, 200_000) : '';
  } catch {
    return Response.json({ error: 'Yêu cầu không hợp lệ' }, { status: 400 });
  }
  return Response.json({ html: await renderMarkdown(content) });
};
