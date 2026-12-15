import { BadRequestException, Body, Controller, Get, NotFoundException, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsInt, Min } from 'class-validator';
import { MoreThanOrEqual } from 'typeorm';
import { Requires } from '../core/decorators/requires.decorator.js';
import { Today } from '../league/xp.js';
import { Plan } from './entities/plan.entity.js';
import { Payment, PaymentProvider, PaymentStatus } from './entities/payment.entity.js';
import { Subscription, SubscriptionStatus } from './entities/subscription.entity.js';

export class CheckoutDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  planId: number;

  @ApiProperty({ enum: PaymentProvider })
  @IsEnum(PaymentProvider)
  provider: PaymentProvider;
}

export class AutoRenewDto {
  @ApiProperty()
  @IsBoolean()
  autoRenew: boolean;
}

async function ActiveSubscription(userId: number) {
  return Subscription.findOne({
    where: { userId: userId, status: SubscriptionStatus.Active, endDate: MoreThanOrEqual(Today()) },
    relations: { plan: true },
    order: { endDate: 'DESC' },
  });
}

@Controller('v1/premium')
@ApiBearerAuth()
export class PremiumPublicController {
  @Get('plans')
  @Requires('premium:get')
  async plans() {
    return Plan.find({ where: { isActive: true }, order: { months: 'ASC' } });
  }

  @Get('me')
  @Requires('premium:get')
  async me(@Req() request: any) {
    const payments = await Payment.find({ where: { userId: request.user.id }, relations: { plan: true }, order: { createdAt: 'DESC' }, take: 20 });
    return {
      subscription: await ActiveSubscription(request.user.id),
      payments: payments.map((x) => ({ id: x.id, plan: x.plan.title, provider: x.provider, amount: x.amount, status: x.status, createdAt: x.createdAt })),
    };
  }

  // To'lov so'rovi yaratiladi; to'lov tasdiqlangach (admin paneldan) Premium faollashadi
  @Post('checkout')
  @Requires('premium:checkout')
  async checkout(@Req() request: any, @Body() payload: CheckoutDto) {
    const plan = await Plan.findOneBy({ id: payload.planId, isActive: true });
    if (!plan) {
      throw new NotFoundException('Plan with given id does not exist');
    }

    const pending = await Payment.existsBy({ userId: request.user.id, status: PaymentStatus.Pending });
    if (pending) {
      throw new BadRequestException('You already have a pending payment');
    }

    const payment = await Payment.save(Payment.create({ userId: request.user.id, planId: plan.id, provider: payload.provider, amount: plan.price }));
    return { id: payment.id, plan: plan.title, amount: payment.amount, provider: payment.provider, status: payment.status };
  }

  @Post('auto-renew')
  @Requires('premium:checkout')
  async autoRenew(@Req() request: any, @Body() payload: AutoRenewDto) {
    const subscription = await ActiveSubscription(request.user.id);
    if (!subscription) {
      throw new NotFoundException('You do not have an active subscription');
    }
    subscription.autoRenew = payload.autoRenew;
    await Subscription.save(subscription);
    return subscription;
  }
}
