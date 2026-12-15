import { Controller, Get, Req } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Requires } from '../core/decorators/requires.decorator.js';
import { PublicUser } from '../auth/user/me.public.controller.js';
import { League } from './entities/league.entity.js';
import { LeagueMember } from './entities/league-member.entity.js';
import { CurrentStreak, GetMember } from './xp.js';

@Controller('v1/league')
@ApiBearerAuth()
export class LeaguePublicController {
  // Mening ligam va undagi reyting (haftalik XP bo'yicha)
  @Get('me')
  @Requires('league:get')
  async me(@Req() request: any) {
    const member = await GetMember(request.user.id);
    const leagues = await League.find({ order: { level: 'ASC' } });
    if (!member) {
      return { league: null, leagues: leagues, members: [], promoteCount: 0, demoteCount: 0 };
    }

    const members = await LeagueMember.find({
      where: { leagueId: member.leagueId },
      relations: { user: true },
      order: { weeklyXp: 'DESC', totalXp: 'DESC', userId: 'ASC' },
      take: 50,
    });

    return {
      league: member.league,
      leagues: leagues,
      promoteCount: member.league.promoteCount,
      demoteCount: member.league.demoteCount,
      members: members.map((x, i) => ({
        rank: i + 1,
        user: PublicUser(x.user),
        weeklyXp: x.weeklyXp,
        totalXp: x.totalXp,
        streak: CurrentStreak(x),
        isMe: x.userId === request.user.id,
      })),
    };
  }
}
