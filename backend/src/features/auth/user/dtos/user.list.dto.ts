import { Expose } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { Gender } from '../../entities/user.entity';

export class UserListDto {
  @Expose()
  @ApiProperty()
  id: number;

  @Expose()
  @ApiProperty()
  username: string;

  @Expose()
  @ApiProperty()
  firstName: string;

  @Expose()
  @ApiProperty()
  lastName: string;

  @Expose()
  @ApiProperty({ nullable: true })
  profileImage: string | null;

  @Expose()
  @ApiProperty({ enum: Gender })
  gender: Gender;

  @Expose()
  @ApiProperty()
  birthDate: string;

  @Expose()
  @ApiProperty()
  phoneNumber: string;
}
