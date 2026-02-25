import { IsString } from 'class-validator';

export class CreateGroupDto {
  @IsString()
  competitionId!: string;

  @IsString()
  name!: string;
}
