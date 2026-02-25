import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { CompetitionsService } from './competitions.service';
import { CreateSeasonDto } from './dto/create-season.dto';
import { CreateCompetitionDto } from './dto/create-competition.dto';
import { CreateGroupDto } from './dto/create-group.dto';
import { CreateClubDto } from './dto/create-club.dto';
import { CreateTeamDto } from './dto/create-team.dto';

@Controller()
export class CompetitionsController {
  constructor(private svc: CompetitionsService) {}

  // Public listing (for clubs / public website)
  @Get('public/competitions')
  listPublic() {
    return this.svc.listPublicCompetitions();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('seasons')
  createSeason(@Body() dto: CreateSeasonDto, @Req() req: any) {
    return this.svc.createSeason(dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('competitions')
  createCompetition(@Body() dto: CreateCompetitionDto, @Req() req: any) {
    return this.svc.createCompetition(dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('groups')
  createGroup(@Body() dto: CreateGroupDto, @Req() req: any) {
    return this.svc.createGroup(dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('clubs')
  createClub(@Body() dto: CreateClubDto, @Req() req: any) {
    return this.svc.createClub(dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('teams')
  createTeam(@Body() dto: CreateTeamDto, @Req() req: any) {
    return this.svc.createTeam(dto, req.user);
  }
}
