import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { MatchesService } from './matches.service';
import { CreateMatchDto } from './dto/create-match.dto';
import { SubmitResultDto } from './dto/submit-result.dto';

@Controller()
export class MatchesController {
  constructor(private svc: MatchesService) {}

  @Get('matches')
  list(@Query('competitionId') competitionId: string) {
    return this.svc.listByCompetition(competitionId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('matches')
  create(@Body() dto: CreateMatchDto, @Req() req: any) {
    return this.svc.create(dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('matches/result')
  submitResult(@Body() dto: SubmitResultDto, @Req() req: any) {
    return this.svc.submitResult(dto, req.user);
  }

  @Get('standings')
  standings(@Query('groupId') groupId: string) {
    return this.svc.standings(groupId);
  }
}
