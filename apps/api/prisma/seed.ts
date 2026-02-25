import { PrismaClient, Role, OrgType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const rounds = Number(process.env.BCRYPT_ROUNDS ?? 12);
  const password = 'Admin123!';
  const passwordHash = await bcrypt.hash(password, rounds);

  const adminEmail = 'admin@local.test';

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { email: adminEmail, passwordHash, name: 'Super Admin' },
  });

  // seed a federation org + region org + committee org for demo
  const fed = await prisma.organization.upsert({
    where: { id: 'seed-fed-org' },
    update: {},
    create: { id: 'seed-fed-org', type: OrgType.FEDERATION, name: 'Seed Federation', country: 'MA' },
  });

  const region = await prisma.organization.upsert({
    where: { id: 'seed-region-org' },
    update: {},
    create: { id: 'seed-region-org', type: OrgType.REGION, name: 'Seed Region League', country: 'MA', region: 'North' },
  });

  const committee = await prisma.organization.upsert({
    where: { id: 'seed-committee-org' },
    update: {},
    create: { id: 'seed-committee-org', type: OrgType.COMMITTEE, name: 'Seed Referee Committee', country: 'MA' },
  });

  // admin is super admin in federation (global view) for MVP
  await prisma.membership.upsert({
    where: { userId_orgId: { userId: admin.id, orgId: fed.id } },
    update: { role: Role.SUPER_ADMIN },
    create: { userId: admin.id, orgId: fed.id, role: Role.SUPER_ADMIN },
  });

  // also allow admin to manage region & committee
  await prisma.membership.upsert({
    where: { userId_orgId: { userId: admin.id, orgId: region.id } },
    update: { role: Role.REGION_ADMIN },
    create: { userId: admin.id, orgId: region.id, role: Role.REGION_ADMIN },
  });

  await prisma.membership.upsert({
    where: { userId_orgId: { userId: admin.id, orgId: committee.id } },
    update: { role: Role.COMMITTEE_ADMIN },
    create: { userId: admin.id, orgId: committee.id, role: Role.COMMITTEE_ADMIN },
  });

  console.log('Seed complete:');
  console.log(`  Admin: ${adminEmail} / ${password}`);
  console.log('  Orgs:', fed.id, region.id, committee.id);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => prisma.$disconnect());
