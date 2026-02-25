import { IsOptional, IsString } from 'class-validator';

export class CreateClubDto {
  @IsString()
  orgId!: string;

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  logoUrl?: string;
}
