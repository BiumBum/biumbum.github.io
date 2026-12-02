import { drizzle } from 'drizzle-orm/d1';
import { env } from 'cloudflare:workers';
import * as schema from './schema';

// Gọi getDb() bên trong mỗi request (trang, endpoint), không tạo sẵn ở cấp module.
export const getDb = () => drizzle(env.DB, { schema });

export * from './schema';
