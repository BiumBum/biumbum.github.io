import { defineMiddleware } from 'astro:middleware';
import { getSessionUser, SESSION_COOKIE } from './lib/auth';

// Các đường dẫn trong /admin mà chưa đăng nhập vẫn được vào
const PUBLIC = ['/admin/login', '/admin/auth/github', '/admin/auth/callback'];

export const onRequest = defineMiddleware(async (context, next) => {
  const path = context.url.pathname.replace(/\/$/, '') || '/';
  const inAdmin = path === '/admin' || path.startsWith('/admin/') || path.startsWith('/api/admin/');
  if (!inAdmin) return next();

  const token = context.cookies.get(SESSION_COOKIE)?.value;
  const user = token ? await getSessionUser(token) : null;
  if (user) context.locals.user = user;

  if (!user && !PUBLIC.includes(path)) {
    if (path.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: 'unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return context.redirect('/admin/login');
  }
  return next();
});
