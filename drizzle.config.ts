import { defineConfig } from 'drizzle-kit';

// Drizzle chỉ dùng để TẠO file migration (không cần khóa API hay token).
// Việc áp dụng migration vào D1 do Wrangler đảm nhiệm (xem các script db:* trong package.json).
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  out: './drizzle',
});
