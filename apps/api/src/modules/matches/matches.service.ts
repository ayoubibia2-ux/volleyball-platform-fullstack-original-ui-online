import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { Role, MatchStatus } from '@prisma/client';
import { CreateMatchDto } from './dto/create-match.dto';
import { SubmitResultDto } from './dto/submit-result.dto';

function canWrite(roleList: Role[]) {
  return roleList.some((r) =>
    [Role.SUPER_ADMIN, Role.FEDERATION_ADMIN, Role.REGION_ADMIN, Role.COMMITTEE_ADMIN].includes(r),
  );
}

@Injectable()
export class MatchesService {
  constructor(private prisma: PrismaService) {}

  listByCompetition(competitionId: string) {
    return this.prisma.match.findMany({
      where: { competitionId },
      include: { homeTeam: true, awayTeam: true, sets: true },
      orderBy: { startTime: 'asc' },
    });
  }

  async create(dto: CreateMatchDto, actor: { roles: Role[] }) {
    if (!canWrite(actor.roles)) throw new ForbiddenException('No write permission');
    return this.prisma.match.create({
      data: {
        competitionId: dto.competitionId,
        groupId: dto.groupId,
        homeTeamId: dto.homeTeamId,
        awayTeamId: dto.awayTeamId,
        venueId: dto.venueId,
        startTime: new Date(dto.startTime),
      },
    });
  }

  // MVP standings calc: simple win/loss + points by sets won (custom rules later via ruleset)
  async submitResult(dto: SubmitResultDto, actor: { userId: string; roles: Role[] }) {
    if (!canWrite(actor.roles)) throw new ForbiddenException('No write permission');

    const match = await this.prisma.match.findUnique({
      where: { id: dto.matchId },
      include: { sets: true, group: { include: { competition: { include: { season: true } } } } },
    });
    if (!match) throw new NotFoundException('Match not found');

    // replace sets
    await this.prisma.matchSet.deleteMany({ where: { matchId: match.id } });
    await this.prisma.matchSet.createMany({
      data: dto.sets.map((s) => ({
        matchId: match.id,
        setNo: s.setNo,
        homePoints: s.homePoints,
        awayPoints: s.awayPoints,
      })),
    });

    // compute set wins and points totals
    let homeSetWins = 0;
    let awaySetWins = 0;
    let homePtsFor = 0, homePtsAgainst = 0, awayPtsFor = 0, awayPtsAgainst = 0;

    for (const s of dto.sets) {
      homePtsFor += s.homePoints;
      homePtsAgainst += s.awayPoints;
      awayPtsFor += s.awayPoints;
      awayPtsAgainst += s.homePoints;
      if (s.homePoints > s.awayPoints) homeSetWins++;
      else if (s.awayPoints > s.homePoints) awaySetWins++;
    }

    const homeWon = homeSetWins > awaySetWins;

    // simple points: winner +2, loser +1 (placeholder). You can swap rules by ruleset later.
    const winnerPts = 2;
    const loserPts = 1;

    const homePoints = homeWon ? winnerPts : loserPts;
    const awayPoints = homeWon ? loserPts : winnerPts;

    // Update match status
    await this.prisma.match.update({
      where: { id: match.id },
      data: { status: MatchStatus.FINISHED },
    });

    // Upsert standings rows
    await this.prisma.standing.upsert({
      where: { groupId_teamId: { groupId: match.groupId, teamId: match.homeTeamId } },
      update: {},
      create: { groupId: match.groupId, teamId: match.homeTeamId },
    });
    await this.prisma.standing.upsert({
      where: { groupId_teamId: { groupId: match.groupId, teamId: match.awayTeamId } },
      update: {},
      create: { groupId: match.groupId, teamId: match.awayTeamId },
    });

    // Fetch standings before (for audit)
    const beforeHome = await this.prisma.standing.findUnique({ where: { groupId_teamId: { groupId: match.groupId, teamId: match.homeTeamId } } });
    const beforeAway = await this.prisma.standing.findUnique({ where: { groupId_teamId: { groupId: match.groupId, teamId: match.awayTeamId } } });

    // Apply updates
    await this.prisma.standing.update({
      where: { groupId_teamId: { groupId: match.groupId, teamId: match.homeTeamId } },
      data: {
        played: { increment: 1 },
        won: { increment: homeWon ? 1 : 0 },
        lost: { increment: homeWon ? 0 : 1 },
        points: { increment: homePoints },
        setsFor: { increment: homeSetWins },
        setsAgainst: { increment: awaySetWins },
        pointsFor: { increment: homePtsFor },
        pointsAgainst: { increment: homePtsAgainst },
      },
    });

    await this.prisma.standing.update({
      where: { groupId_teamId: { groupId: match.groupId, teamId: match.awayTeamId } },
      data: {
        played: { increment: 1 },
        won: { increment: homeWon ? 0 : 1 },
        lost: { increment: homeWon ? 1 : 0 },
        points: { increment: awayPoints },
        setsFor: { increment: awaySetWins },
        setsAgainst: { increment: homeSetWins },
        pointsFor: { increment: awayPtsFor },
        pointsAgainst: { increment: awayPtsAgainst },
      },
    });

    const afterHome = await this.prisma.standing.findUnique({ where: { groupId_teamId: { groupId: match.groupId, teamId: match.homeTeamId } } });
    const afterAway = await this.prisma.standing.findUnique({ where: { groupId_teamId: { groupId: match.groupId, teamId: match.awayTeamId } } });

    // Audit log
    const seasonOrgId = match.group.competition.season.orgId;
    await this.prisma.auditLog.createMany({
      data: [
        {
          actorUserId: actor.userId,
          orgId: seasonOrgId,
          action: 'SUBMIT_RESULT',
          entity: 'Standing',
          entityId: `${match.groupId}:${match.homeTeamId}`,
          beforeJson: beforeHome as any,
          afterJson: afterHome as any,
        },
        {
          actorUserId: actor.userId,
          orgId: seasonOrgId,
          action: 'SUBMIT_RESULT',
          entity: 'Standing',
          entityId: `${match.groupId}:${match.awayTeamId}`,
          beforeJson: beforeAway as any,
          afterJson: afterAway as any,
        },
      ],
    });

    return { ok: true, matchId: match.id };
  }

  standings(groupId: string) {
    return this.prisma.standing.findMany({
      where: { groupId },
      include: { team: true },
      orderBy: [{ points: 'desc' }, { setsFor: 'desc' }, { pointsFor: 'desc' }],
    });
  }
}
