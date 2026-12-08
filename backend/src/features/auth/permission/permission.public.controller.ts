import { BadRequestException, Body, ConflictException, Controller, Delete, Get, Inject, NotFoundException, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { PermissionCreateDto } from './dtos/permission.create.dto';
import { Permission } from '../entities/permission.entity';
import { ILike, Not } from 'typeorm';
import { PermissionUpdateDto } from './dtos/permission.update.dto';
import { RolePermission } from '../entities/role-permission.entity';
import { plainToInstance } from 'class-transformer';
import { PermissionListDto } from './dtos/permission.list.dto';
import { UserPermission } from '../entities/user-permission.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/permissions')
@ApiBearerAuth()
export class PermissionPublicController {
  constructor(@Inject(CACHE_MANAGER) private cache: Cache) {}

  @Post('create')
  @Requires('permission:create')
  async create(@Body() payload: PermissionCreateDto) {
    const alreadyExists = await Permission.existsBy({ resource: ILike(payload.resource), action: ILike(payload.action) });
    if (alreadyExists) {
      throw new ConflictException('Permission with given resource and action already exists');
    }

    let newPermission: Permission = Permission.create(payload as Permission);
    await Permission.save(newPermission);
    return newPermission;
  }

  @Get('get-all')
  @Requires('permission:get-all')
  async getAll() {
    const permissions = await Permission.find();
    return plainToInstance(PermissionListDto, permissions);
  }

  @Patch('update/:id')
  @Requires('permission:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: PermissionUpdateDto) {
    let permission = await Permission.findOneBy({ id: id });
    if (!permission) {
      throw new NotFoundException('Permission with given id does not exist');
    }

    permission.resource = payload.resource ?? permission.resource;
    permission.action = payload.action ?? permission.action;
    permission.description = payload.description ?? permission.description;

    const alreadyExists = await Permission.existsBy({
      id: Not(permission.id),
      resource: ILike(permission.resource),
      action: ILike(permission.action),
    });

    if (alreadyExists) {
      throw new ConflictException('Permission with given resource and action already exists');
    }

    await Permission.save(permission);
    await this.cache.clear();

    return permission;
  }

  @Delete('delete/:id')
  @Requires('permission:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let permission = await Permission.findOneBy({ id: id });
    if (!permission) {
      throw new NotFoundException('Permission with given id does not exist');
    }

    const isUsed = await RolePermission.existsBy({ permissionId: permission.id });
    const isUsedByUser = await UserPermission.existsBy({ permissionId: permission.id });
    if (isUsed || isUsedByUser) {
      throw new BadRequestException('Permission is being used');
    }

    await Permission.remove(permission);
  }
}
