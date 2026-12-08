import { BadRequestException, Body, ConflictException, Controller, Delete, Get, Inject, NotFoundException, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { RoleCreateDto } from './dtos/role.create.dto';
import { Role } from '../entities/role.entity';
import { ILike, Not } from 'typeorm';
import { RoleUpdateDto } from './dtos/role.update.dto';
import { UserRole } from '../entities/user-role.entity';
import { Permission } from '../entities/permission.entity';
import { plainToInstance } from 'class-transformer';
import { RoleListDto } from './dtos/role.list.dto';
import { RolePermissionDto } from './dtos/role.permission.dto';
import { RolePermission } from '../entities/role-permission.entity';
import { Requires } from '../../../core/decorators/requires.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('v1/roles')
@ApiBearerAuth()
export class RolePublicController {
  constructor(@Inject(CACHE_MANAGER) private cache: Cache) {}

  @Post('create')
  @Requires('role:create')
  async create(@Body() payload: RoleCreateDto) {
    const alreadyExists = await Role.existsBy({ title: ILike(payload.title) });
    if (alreadyExists) {
      throw new ConflictException('Role with given title already exists');
    }

    let newRole: Role = Role.create(payload as Role);
    await Role.save(newRole);
    return newRole;
  }

  @Get('get-all')
  async getAll() {
    const roles = await Role.find();
    return plainToInstance(RoleListDto, roles);
  }

  @Get('get/:id')
  @Requires('role:get')
  async get(@Param('id', ParseIntPipe) id: number) {
    const role = await Role.findOne({
      where: { id: id },
      relations: { permissions: { permission: true } },
    });
    if (!role) {
      throw new NotFoundException('Role with given id does not exist');
    }

    return {
      id: role.id,
      title: role.title,
      description: role.description,
      permissions: role.permissions.map((x) => x.permission),
    };
  }

  @Patch('update/:id')
  @Requires('role:update')
  async update(@Param('id', ParseIntPipe) id: number, @Body() payload: RoleUpdateDto) {
    let role = await Role.findOneBy({ id: id });
    if (!role) {
      throw new NotFoundException('Role with given id does not exist');
    }

    role.title = payload.title ?? role.title;
    role.description = payload.description ?? role.description;

    const alreadyExists = await Role.existsBy({ id: Not(role.id), title: ILike(role.title) });
    if (alreadyExists) {
      throw new ConflictException('Role with given title already exists');
    }

    await Role.save(role);

    return role;
  }

  @Delete('delete/:id')
  @Requires('role:delete')
  async delete(@Param('id', ParseIntPipe) id: number) {
    let role = await Role.findOneBy({ id: id });
    if (!role) {
      throw new NotFoundException('Role with given id does not exist');
    }

    const isUsed = await UserRole.existsBy({ roleId: role.id });
    if (isUsed) {
      throw new BadRequestException('Role is being used');
    }

    await Role.remove(role);
  }

  @Post('add-permission/:id')
  @Requires('role:add-permission')
  async addPermission(@Param('id', ParseIntPipe) id: number, @Body() payload: RolePermissionDto) {
    const role = await Role.findOneBy({ id: id });
    if (!role) {
      throw new NotFoundException('Role with given id does not exist');
    }

    const permission = await Permission.findOneBy({ id: payload.permissionId });
    if (!permission) {
      throw new NotFoundException('Permission with given id does not exist');
    }

    const alreadyExists = await RolePermission.existsBy({ roleId: id, permissionId: payload.permissionId });
    if (alreadyExists) {
      throw new ConflictException('Role already has this permission');
    }

    let newRolePermission = RolePermission.create({ roleId: id, permissionId: payload.permissionId });
    await RolePermission.save(newRolePermission);
    await this.cache.clear();
  }

  @Delete('remove-permission/:id/:permissionId')
  @Requires('role:remove-permission')
  async removePermission(@Req() request: any, @Param('id', ParseIntPipe) id: number, @Param('permissionId', ParseIntPipe) permissionId: number) {
    const hasThisRole = await UserRole.existsBy({ userId: request.user.id, roleId: id });
    if (hasThisRole) {
      throw new BadRequestException('You cannot change your own role');
    }

    let rolePermission = await RolePermission.findOneBy({ roleId: id, permissionId: permissionId });
    if (!rolePermission) {
      throw new NotFoundException('Role does not have this permission');
    }

    await RolePermission.remove(rolePermission);
    await this.cache.clear();
  }
}
