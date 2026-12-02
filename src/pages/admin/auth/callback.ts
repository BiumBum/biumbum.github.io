import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { cookieOptions, createSession, SESSION_COOKIE, STATE_COOKIE } from '../../../lib/auth';

export const prerender = false;

// Bước 2: GitHub chuyển người dùng về đây kèm mã tạm thời (code).
export const GET: APIRoute = async ({ url, cookies, redirect }) => {
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const savedState = cookies.get(STATE_COOKIE)?.value;
  cookies.delete(STATE_COOKIE, { path: '/admin/auth' });

  if (!code || !state || !savedState || state !== savedState) {
    return redirect('/admin/login?error=1');
  }

  try {
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'User-Agent': 'bumvibe',
      },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: new URL('/admin/auth/callback', url.origin).href,
      }),
    });
    const { access_token } = (await tokenRes.json()) as { access_token?: string };
    if (!access_token) return redirect('/admin/login?error=1');

    const userRes = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${access_token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'bumvibe',
      },
    });
    if (!userRes.ok) return redirect('/admin/login?error=1');
    const gh = (await userRes.json()) as { id: number; login: string };

    // Chỉ cho đúng tài khoản GitHub của chủ trang (so sánh bằng ID số, không phải tên).
    // Nếu thiếu ADMIN_GITHUB_ID thì Number(...) là NaN và mọi người đều bị từ chối.
    if (gh.id !== Number(env.ADMIN_GITHUB_ID)) return redirect('/admin/login?error=denied');

    // Token của GitHub chỉ dùng một lần ở đây và không được lưu lại.
    const { token, maxAge } = await createSession({ githubId: gh.id, login: gh.login });
    cookies.set(SESSION_COOKIE, token, cookieOptions(maxAge));
    return redirect('/admin');
  } catch {
    return redirect('/admin/login?error=1');
  }
};
