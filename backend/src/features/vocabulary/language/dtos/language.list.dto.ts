import { ApiProperty } from '@nestjs/swagger';

export class LanguageListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  title: string;

  @ApiProperty()
  nativeTitle: string;

  @ApiProperty()
  shortCode: string;

  @ApiProperty()
  isRtl: boolean;
}
