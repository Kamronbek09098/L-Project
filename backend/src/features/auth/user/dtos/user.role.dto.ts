import { IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UserRoleDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  roleId: number;
}
