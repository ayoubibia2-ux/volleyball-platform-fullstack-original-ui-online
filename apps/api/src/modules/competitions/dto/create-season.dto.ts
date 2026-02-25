import { IsOptional, IsString, IsDateString } from 'class-validator';

export class CreateSeasonDto {
  @IsString()
  orgId!: string;

  @IsString()
  name!: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}
