import { IsEnum, IsOptional, IsString } from 'class-validator';
import { OrgType } from '@prisma/client';

export class CreateOrgDto {
  @IsEnum(OrgType)
  type!: OrgType;

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  region?: string;
}
