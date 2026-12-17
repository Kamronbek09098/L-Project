import { Module } from '@nestjs/common';
import { UserPublicController } from './auth/user/user.public.controller.js';
import { DevicesPublicController } from './auth/user/devices.public.controller.js';
import { DictionaryPublicController } from './vocabulary/dictionary/dictionary.public.controller.js';
import { PartOfSpeechPublicController } from './vocabulary/part-of-speech/part-of-speech.public.controller.js';
import { PropertyCategoryPublicController } from './vocabulary/property-category/property-category.public.controller.js';
import { WordPublicController } from './vocabulary/word/word.public.controller.js';
import { CollocationPublicController } from './vocabulary/collocation/collocation.public.controller.js';
import { WordListCategoryPublicController } from './vocabulary/word-list-category/word-list-category.public.controller.js';
import { WordListPublicController } from './vocabulary/word-list/word-list.public.controller.js';
import { WordProgressPublicController } from './vocabulary/word-progress/word-progress.public.controller.js';
import { EssentialPublicController } from './vocabulary/essential/essential.public.controller.js';
import { MePublicController, UserSearchPublicController } from './auth/user/me.public.controller.js';
import { QuizPublicController } from './vocabulary/quiz/quiz.public.controller.js';
import { LeaguePublicController } from './league/league.public.controller.js';
import { DuelPublicController } from './duel/duel.public.controller.js';
import { PremiumPublicController } from './premium/premium.public.controller.js';
import { AiPublicController } from './ai/ai.public.controller.js';
import { MistakePublicController } from './ai/mistake.public.controller.js';
import { ContentPublicController, CoursePublicController, GrammarPublicController } from './learn/learn.public.controller.js';
import { JournalPublicController, NotificationPublicController, ProfilePublicController } from './learn/social.public.controller.js';

@Module({
  controllers: [
    UserPublicController,
    DevicesPublicController,
    DictionaryPublicController,
    PartOfSpeechPublicController,
    PropertyCategoryPublicController,
    WordPublicController,
    CollocationPublicController,
    WordListCategoryPublicController,
    WordListPublicController,
    WordProgressPublicController,
    EssentialPublicController,
    MePublicController,
    UserSearchPublicController,
    QuizPublicController,
    LeaguePublicController,
    DuelPublicController,
    PremiumPublicController,
    AiPublicController,
    MistakePublicController,
    CoursePublicController,
    GrammarPublicController,
    ContentPublicController,
    JournalPublicController,
    NotificationPublicController,
    ProfilePublicController,
  ],
})
export class UsersModule {}
