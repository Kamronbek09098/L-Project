import { IsBoolean, IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UserPermissionDto {
  @IsInt()
  @Min(1)
  @ApiProperty()
  permissionId: number;

  @IsBoolean()
  @ApiProperty()
  isAllowed: boolean;
}
