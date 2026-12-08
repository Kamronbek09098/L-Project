import { BadRequestException, Body, ConflictException, Controller, Delete, Get, Inject, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, Req, UnauthorizedException } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { UserCreateDto } from './dtos/user.create.dto';
import { User } from '../entities/user.entity';
import { JwtService } from '@nestjs/jwt';
import { ILike, Not } from 'typeorm';
import { UserUpdateDto } from './dtos/user.update.dto';
import { Role } from '../entities/role.entity';
import { UserRole } from '../entities/user-role.entity';
import { plainToInstance } from 'class-transformer';
import { UserListDto } from './dtos/user.list.dto';
import { UserRoleDto } from './dtos/user.role.dto';
import { UserFilterDto } from './dtos/user.filter.dto';
import { UserPermissionDto } from './dtos/user.permission.dto';
import { Permission } from '../entities/permission.entity';
import { UserPermission } from '../entities/user-permission.entity';
import { IsString, MaxLength } from 'class-validator';
import * as bcrypt from 'bcrypt';
import { GetUserPermissions, PermissionsCacheKey } from '../auth.permissions';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';

export class UserSignInDto {
  @ApiProperty()
  @IsString()
  @MaxLength(100)
  login: string;

  @ApiProperty()
  @IsString()
  @MaxLength(100)
  password: string;
}

@Controller('v1/users')
@ApiBearerAuth()
export class UserPublicController {
  constructor(
    private jwt: JwtService,
    @Inject(CACHE_MANAGER) private cache: Cache,
  ) {}

  @Post('sign-in')
  async signIn(@Body() payload: UserSignInDto) {
    const user = await User.findOneBy({ username: payload.login });
    if (!user) {
      throw new UnauthorizedException('Wrong login or password');
    }

    const isPasswordCorrect = await bcrypt.compare(payload.password, user.password);
    if (!isPasswordCorrect) {
      throw new UnauthorizedException('Wrong login or password');
    }

    const jwtPayload = { id: user.id };
    const accessToken = await this.jwt.signAsync(jwtPayload);

    const permissions = await GetUserPermissions(user.id);

    return { accessToken: accessToken, permissions: permissions };
  }

  @Post('create')
  @Requires('user:create')
  async create(@Body() payload: UserCreateDto) {
    const alreadyExists = await User.existsBy({ username: ILike(payload.username) });
    if (alreadyExists) {
      throw new ConflictException('User with given username already exists');
    }

    if (new Date(payload.birthDate) > new Date()) {
      throw new BadRequestException('Birth date cannot be in the future');
    }

    let newUser: User = User.create(payload as User);
    newUser.password = await bcrypt.hash(payload.password, 10);
    await User.save(newUser);
    return plainToInstance(UserListDto, newUser, { excludeExtraneousValues: true });
  }

  @Get('get-all')
  @Requires('user:get-all')
  async getAll(@Query() filter: UserFilterDto) {
    const page = filter.page ?? 1;
    const limit = filter.limit ?? 50;

    const [users, total] = await User.findAndCount({
      order: { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const totalPages = Math.ceil(total / limit);

    let previousPage: number | null = null;
    if (page > 1) {
      previousPage = page - 1;
    }

    let nextPage: number | null = null;
    if (page < totalPages) {
      nextPage = page + 1;
    }

    return {
      totalCount: total,
      totalPages: totalPages,
      previousPage: previousPage,
      currentPage: page,
      nextPage: nextPage,
      data: plainToInstance(UserListDto, users, { excludeExtraneousValues: true }),
    };
  }

  @Get('get/:id')
  @Requires('user:get')
  async get(@Param('id', ParseIntPipe) id: number) {
    const user = await User.findOne({
      where: { id: id },
      relations: { roles: { role: true }, permissions: { permission: true } },
    });
    if (!user) {
      throw new NotFoundException('User with given id does not exist');
    }

    return {
      ...plainToInstance(UserListDto, user, { excludeExtraneousValues: true }),
      roles: user.roles.map((x) => x.role),
      permissions: user.permissions.map((x) => ({ ...x.permission, isAllowed: x.isAllowed })),
    };
  }

  @Patch('update/:id')
  @Requires('user:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: UserUpdateDto) {
    let user = await User.findOneBy({ id: id });
    if (!user) {
      throw new NotFoundException('User with given id does not exist');
    }

    if (payload.birthDate && new Date(payload.birthDate) > new Date()) {
      throw new BadRequestException('Birth date cannot be in the future');
    }

    user.username = payload.username ?? user.username;
    user.firstName = payload.firstName ?? user.firstName;
    user.lastName = payload.lastName ?? user.lastName;
    user.profileImage = payload.profileImage ?? user.profileImage;
    user.gender = payload.gender ?? user.gender;
    user.birthDate = payload.birthDate ?? user.birthDate;
    user.phoneNumber = payload.phoneNumber ?? user.phoneNumber;

    if (payload.password) {
      user.password = await bcrypt.hash(payload.password, 10);
    }

    const alreadyExists = await User.existsBy({ id: Not(user.id), username: ILike(user.username) });
    if (alreadyExists) {
      throw new ConflictException('User with given username already exists');
    }

    await User.save(user);

    return plainToInstance(UserListDto, user, { excludeExtraneousValues: true });
  }

  @Delete('delete/:id')
  @Requires('user:delete')
  async delete(@Req() request: any, @Param('id', ParseIntPipe) id: number) {
    if (id === request.user.id) {
      throw new BadRequestException('You cannot delete yourself');
    }

    let user = await User.findOneBy({ id: id });
    if (!user) {
      throw new NotFoundException('User with given id does not exist');
    }

    await User.remove(user);
    await this.cache.del(PermissionsCacheKey(id));
  }

  @Post('add-role/:id')
  @Requires('user:add-role')
  async addRole(@Param('id', ParseIntPipe) id: number, @Body() payload: UserRoleDto) {
    const user = await User.findOneBy({ id: id });
    if (!user) {
      throw new NotFoundException('User with given id does not exist');
    }

    const role = await Role.findOneBy({ id: payload.roleId });
    if (!role) {
      throw new NotFoundException('Role with given id does not exist');
    }

    const alreadyExists = await UserRole.existsBy({ userId: id, roleId: payload.roleId });
    if (alreadyExists) {
      throw new ConflictException('User already has this role');
    }

    let newUserRole = UserRole.create({ userId: id, roleId: payload.roleId });
    await UserRole.save(newUserRole);
    await this.cache.del(PermissionsCacheKey(id));
  }

  @Delete('remove-role/:id/:roleId')
  @Requires('user:remove-role')
  async removeRole(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Param('roleId', ParseIntPipe) roleId: number) {
    if (id === request.user.id) {
      throw new BadRequestException('You cannot change your own roles');
    }

    let userRole = await UserRole.findOneBy({ userId: id, roleId: roleId });
    if (!userRole) {
      throw new NotFoundException('User does not have this role');
    }

    await UserRole.remove(userRole);
    await this.cache.del(PermissionsCacheKey(id));
  }

  @Post('set-permission/:id')
  @Requires('user:set-permission')
  async setPermission(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Body() payload: UserPermissionDto) {
    if (id === request.user.id) {
      throw new BadRequestException('You cannot change your own permissions');
    }

    const user = await User.findOneBy({ id: id });
    if (!user) {
      throw new NotFoundException('User with given id does not exist');
    }

    const permission = await Permission.findOneBy({ id: payload.permissionId });
    if (!permission) {
      throw new NotFoundException('Permission with given id does not exist');
    }

    let userPermission = await UserPermission.findOneBy({ userId: id, permissionId: payload.permissionId });
    if (!userPermission) {
      userPermission = UserPermission.create({ userId: id, permissionId: payload.permissionId });
    }

    userPermission.isAllowed = payload.isAllowed;
    await UserPermission.save(userPermission);
    await this.cache.del(PermissionsCacheKey(id));
  }

  @Delete('remove-permission/:id/:permissionId')
  @Requires('user:remove-permission')
  async removePermission(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Param('permissionId', ParseIntPipe) permissionId: number) {
    if (id === request.user.id) {
      throw new BadRequestException('You cannot change your own permissions');
    }

    let userPermission = await UserPermission.findOneBy({ userId: id, permissionId: permissionId });
    if (!userPermission) {
      throw new NotFoundException('User does not have this permission');
    }

    await UserPermission.remove(userPermission);
    await this.cache.del(PermissionsCacheKey(id));
  }
}
