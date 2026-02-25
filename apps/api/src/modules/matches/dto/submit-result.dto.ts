import { IsArray, IsInt, IsString, ValidateNested, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';

class SetScoreDto {
  @IsInt()
  setNo!: number;

  @IsInt()
  homePoints!: number;

  @IsInt()
  awayPoints!: number;
}

export class SubmitResultDto {
  @IsString()
  matchId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SetScoreDto)
  sets!: SetScoreDto[];
}
