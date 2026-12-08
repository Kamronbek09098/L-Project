import { ApiProperty } from '@nestjs/swagger';
import { CefrLevel } from '../../entities/meaning.entity';

export class MeaningListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  wordId: number;

  @ApiProperty({ nullable: true })
  shortValue: string | null;

  @ApiProperty()
  value: string;

  @ApiProperty({ nullable: true })
  normalizedValue: string | null;

  @ApiProperty({ nullable: true })
  notes: string | null;

  @ApiProperty({ nullable: true, enum: CefrLevel })
  cefrLevel: CefrLevel | null;

  @ApiProperty()
  position: number;
}
