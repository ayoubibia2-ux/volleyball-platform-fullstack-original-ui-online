import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateOrgDto } from './dto/create-org.dto';
import { Role } from '@prisma/client';

@Injectable()
export class OrgsService {
  constructor(private prisma: PrismaService) {}

  listForUser(userId: string) {
    return this.prisma.organization.findMany({
      where: { memberships: { some: { userId, status: 'ACTIVE' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateOrgDto, actor: { userId: string; roles: Role[] }) {
    if (!actor.roles.includes(Role.SUPER_ADMIN)) throw new ForbiddenException('Only SUPER_ADMIN can create orgs');

    const org = await this.prisma.organization.create({ data: dto });
    await this.prisma.membership.create({
      data: { userId: actor.userId, orgId: org.id, role: Role.SUPER_ADMIN },
    });
    return org;
  }
}
