import { IsOptional, IsString } from 'class-validator';

export class CreateTeamDto {
  @IsString()
  clubId!: string;

  @IsString()
  groupId!: string;

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  code?: string;
}
