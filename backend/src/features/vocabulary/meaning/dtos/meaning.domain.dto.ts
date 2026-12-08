import { IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MeaningDomainDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  domainId: number;
}
