import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'aisousos@gmail.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'j9N8CLFJTo6KqdnUczetlbkaXY4w';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: 'ADMIN', isActive: true },
    create: {
      name: 'عبد الغاني',
      email: 'aisousos@gmail.com',
      phone: '+213660672658',
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    },
    select: { id: true, email: true, role: true },
  });

  // Minimal default settings (no fake catalog data)
  await prisma.setting.upsert({
    where: { key: 'store.name' },
    update: {},
    create: { key: 'store.name', value: 'متجر الجزائر' },
  });
  await prisma.setting.upsert({
    where: { key: 'orders.require_admin_approval' },
    update: {},
    create: { key: 'orders.require_admin_approval', value: true },
  });

  console.log('Seed completed (DEV ONLY). Admin user:', admin);
  console.log('Change SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD in env for local dev. Do NOT use this seed as production data.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

