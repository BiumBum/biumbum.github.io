import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { cookieOptions, randomToken, STATE_COOKIE } from '../../../lib/auth';

export const prerender = false;

// Bước 1: chuyển người dùng sang GitHub để xác nhận danh tính.
export const GET: APIRoute = ({ cookies, url, redirect }) => {
  const state = randomToken(16); // chuỗi ngẫu nhiên chống giả mạo yêu cầu (CSRF)
  cookies.set(STATE_COOKIE, state, cookieOptions(600, '/admin/auth'));
  const params = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: new URL('/admin/auth/callback', url.origin).href,
    state,
    allow_signup: 'false',
  });
  return redirect(`https://github.com/login/oauth/authorize?${params}`);
};
