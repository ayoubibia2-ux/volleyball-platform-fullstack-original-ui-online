import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateCompetitionDto {
  @IsString()
  seasonId!: string;

  @IsString()
  name!: string;

  @IsString()
  level!: string;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;
}
