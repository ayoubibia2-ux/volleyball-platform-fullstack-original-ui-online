import { IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateMatchDto {
  @IsString()
  competitionId!: string;

  @IsString()
  groupId!: string;

  @IsString()
  homeTeamId!: string;

  @IsString()
  awayTeamId!: string;

  @IsDateString()
  startTime!: string;

  @IsOptional()
  @IsString()
  venueId?: string;
}
