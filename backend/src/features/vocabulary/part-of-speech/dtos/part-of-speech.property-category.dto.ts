import { IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PartOfSpeechPropertyCategoryDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  propertyCategoryId: number;
}
