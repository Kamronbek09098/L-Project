import { IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RolePermissionDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  permissionId: number;
}
