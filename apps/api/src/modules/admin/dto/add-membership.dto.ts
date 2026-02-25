import { IsEnum, IsString } from 'class-validator';
import { Role } from '@prisma/client';

export class AddMembershipDto {
  @IsString()
  userId!: string;

  @IsString()
  orgId!: string;

  @IsEnum(Role)
  role!: Role;
}
