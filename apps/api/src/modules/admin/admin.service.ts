import { Injectable, ForbiddenException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { AddMembershipDto } from './dto/add-membership.dto';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  private ensureSuper(actor: { roles: Role[] }) {
    if (!actor.roles.includes(Role.SUPER_ADMIN)) throw new ForbiddenException('SUPER_ADMIN only');
  }

  async createUser(dto: CreateUserDto, actor: { roles: Role[] }) {
    this.ensureSuper(actor);
    const rounds = Number(process.env.BCRYPT_ROUNDS ?? 12);

    const email = dto.email.toLowerCase();
    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new ConflictException('Email already exists');

    const passwordHash = await bcrypt.hash(dto.password, rounds);
    const user = await this.prisma.user.create({
      data: { email, passwordHash, name: dto.name, phone: dto.phone },
      select: { id: true, email: true, name: true, phone: true, createdAt: true },
    });

    if (dto.orgId && dto.role) {
      await this.prisma.membership.create({
        data: { userId: user.id, orgId: dto.orgId, role: dto.role },
      });
    }

    return user;
  }

  async addMembership(dto: AddMembershipDto, actor: { roles: Role[] }) {
    this.ensureSuper(actor);
    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) throw new NotFoundException('User not found');
    const org = await this.prisma.organization.findUnique({ where: { id: dto.orgId } });
    if (!org) throw new NotFoundException('Org not found');

    return this.prisma.membership.upsert({
      where: { userId_orgId: { userId: dto.userId, orgId: dto.orgId } },
      update: { role: dto.role, status: 'ACTIVE' },
      create: { userId: dto.userId, orgId: dto.orgId, role: dto.role },
    });
  }

  async listUsers(actor: { roles: Role[] }) {
    this.ensureSuper(actor);
    return this.prisma.user.findMany({
      select: { id: true, email: true, name: true, phone: true, isActive: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async listOrgs(actor: { roles: Role[] }) {
    this.ensureSuper(actor);
    return this.prisma.organization.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
  }

  async listMemberships(userId: string, actor: { roles: Role[] }) {
    this.ensureSuper(actor);
    return this.prisma.membership.findMany({
      where: { userId },
      include: { org: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}
