import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { Role } from '@prisma/client';
import { CreateSeasonDto } from './dto/create-season.dto';
import { CreateCompetitionDto } from './dto/create-competition.dto';
import { CreateGroupDto } from './dto/create-group.dto';
import { CreateClubDto } from './dto/create-club.dto';
import { CreateTeamDto } from './dto/create-team.dto';

function canWrite(roleList: Role[]) {
  return roleList.some((r) =>
    [Role.SUPER_ADMIN, Role.FEDERATION_ADMIN, Role.REGION_ADMIN, Role.COMMITTEE_ADMIN].includes(r),
  );
}

@Injectable()
export class CompetitionsService {
  constructor(private prisma: PrismaService) {}

  async createSeason(dto: CreateSeasonDto, actor: { userId: string; roles: Role[]; orgIds: string[] }) {
    if (!canWrite(actor.roles)) throw new ForbiddenException('No write permission');
    if (!actor.orgIds.includes(dto.orgId) && !actor.roles.includes(Role.SUPER_ADMIN))
      throw new ForbiddenException('Not in org');

    return this.prisma.season.create({
      data: {
        orgId: dto.orgId,
        name: dto.name,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      },
    });
  }

  async createCompetition(dto: CreateCompetitionDto, actor: { roles: Role[] }) {
    if (!canWrite(actor.roles)) throw new ForbiddenException('No write permission');
    return this.prisma.competition.create({
      data: {
        seasonId: dto.seasonId,
        name: dto.name,
        level: dto.level,
        isPublic: dto.isPublic ?? true,
      },
    });
  }

  createGroup(dto: CreateGroupDto, actor: { roles: Role[] }) {
    if (!canWrite(actor.roles)) throw new ForbiddenException('No write permission');
    return this.prisma.group.create({ data: dto });
  }

  createClub(dto: CreateClubDto, actor: { roles: Role[]; orgIds: string[] }) {
    if (!canWrite(actor.roles)) throw new ForbiddenException('No write permission');
    if (!actor.orgIds.includes(dto.orgId) && !actor.roles.includes(Role.SUPER_ADMIN))
      throw new ForbiddenException('Not in org');
    return this.prisma.club.create({ data: dto });
  }

  async createTeam(dto: CreateTeamDto, actor: { roles: Role[] }) {
    if (!canWrite(actor.roles)) throw new ForbiddenException('No write permission');
    const team = await this.prisma.team.create({ data: dto });
    // initialize standing row (optional)
    await this.prisma.standing.upsert({
      where: { groupId_teamId: { groupId: dto.groupId, teamId: team.id } },
      update: {},
      create: { groupId: dto.groupId, teamId: team.id },
    });
    return team;
  }

  listPublicCompetitions() {
    return this.prisma.competition.findMany({ where: { isPublic: true }, orderBy: { createdAt: 'desc' } });
  }
}
