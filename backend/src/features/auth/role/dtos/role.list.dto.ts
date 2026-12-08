import { ApiProperty } from '@nestjs/swagger';

export class RoleListDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  title: string;

  @ApiProperty({ nullable: true })
  description: string | null;
}
