import { BadRequestException, Controller, ForbiddenException, Get, NotFoundException, Param, ParseIntPipe, Post, Req } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { In, Not } from 'typeorm';
import { Requires } from '../../core/decorators/requires.decorator.js';
import { DeviceSession, DeviceStatus } from '../entities/device-session.entity.js';
import { RevokeLockedUntil } from './devices.js';

async function Current(request: any) {
  const deviceId: string | undefined = request.user.deviceId;
  return deviceId ? DeviceSession.findOneBy({ userId: request.user.id, deviceId: deviceId }) : null;
}

// Sozlamalar → Qurilmalar: akkauntga ulangan faol qurilmalar
@Controller('v1/devices')
@ApiBearerAuth()
export class DevicesPublicController {
  @Get()
  @Requires('me:get')
  async getAll(@Req() request: any) {
    const current = await Current(request);
    const sessions = await DeviceSession.find({ where: { userId: request.user.id, status: DeviceStatus.Active }, order: { lastSeenAt: 'DESC' } });
    return sessions.map((x) => {
      const isCurrent = x.id === current?.id;
      const lockedUntil = isCurrent ? null : RevokeLockedUntil(current, x);
      return {
        id: x.id,
        userAgent: x.userAgent,
        ipAddress: x.ipAddress,
        lastSeenAt: x.lastSeenAt,
        createdAt: x.createdAt,
        isCurrent: isCurrent,
        canRevoke: !isCurrent && !lockedUntil,
        revokeLockedUntil: lockedUntil,
      };
    });
  }

  @Post(':id/revoke')
  @Requires('me:update')
  async revoke(@Req() request: any, @Param('id', ParseIntPipe) id: number) {
    const current = await Current(request);
    const session = await DeviceSession.findOneBy({ id: id, userId: request.user.id, status: DeviceStatus.Active });
    if (!session) {
      throw new NotFoundException('Device does not exist');
    }
    if (session.id === current?.id) {
      throw new BadRequestException('Use sign out for the current device');
    }
    if (RevokeLockedUntil(current, session)) {
      throw new ForbiddenException('A new device cannot sign out older devices for 24 hours');
    }
    await DeviceSession.update({ id: session.id }, { status: DeviceStatus.Revoked, revokedAt: new Date() });
    return { revoked: 1 };
  }

  @Post('revoke-others')
  @Requires('me:update')
  async revokeOthers(@Req() request: any) {
    const current = await Current(request);
    const others = await DeviceSession.find({ where: { userId: request.user.id, status: DeviceStatus.Active, ...(current ? { id: Not(current.id) } : {}) } });
    if (others.some((x) => RevokeLockedUntil(current, x))) {
      throw new ForbiddenException('A new device cannot sign out older devices for 24 hours');
    }
    if (others.length) {
      await DeviceSession.update({ id: In(others.map((x) => x.id)) }, { status: DeviceStatus.Revoked, revokedAt: new Date() });
    }
    return { revoked: others.length };
  }

  // Joriy qurilmadan chiqish: token boshqa ishlamaydi
  @Post('sign-out')
  @Requires('me:get')
  async signOut(@Req() request: any) {
    const current = await Current(request);
    if (current) {
      await DeviceSession.update({ id: current.id }, { status: DeviceStatus.Revoked, revokedAt: new Date() });
    }
    return { ok: true };
  }
}
