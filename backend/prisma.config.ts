import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Use direct/session connection for Prisma CLI migrations (Supabase pooler).
    url: env('DIRECT_URL'),
  },
});
