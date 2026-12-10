import { Module } from '@nestjs/common';
import { UserPublicController } from './auth/user/user.public.controller.js';
import { DictionaryPublicController } from './vocabulary/dictionary/dictionary.public.controller.js';
import { PartOfSpeechPublicController } from './vocabulary/part-of-speech/part-of-speech.public.controller.js';
import { PropertyCategoryPublicController } from './vocabulary/property-category/property-category.public.controller.js';
import { WordPublicController } from './vocabulary/word/word.public.controller.js';
import { CollocationPublicController } from './vocabulary/collocation/collocation.public.controller.js';
import { WordListCategoryPublicController } from './vocabulary/word-list-category/word-list-category.public.controller.js';
import { WordListPublicController } from './vocabulary/word-list/word-list.public.controller.js';
import { WordProgressPublicController } from './vocabulary/word-progress/word-progress.public.controller.js';

@Module({
  controllers: [
    UserPublicController,
    DictionaryPublicController,
    PartOfSpeechPublicController,
    PropertyCategoryPublicController,
    WordPublicController,
    CollocationPublicController,
    WordListCategoryPublicController,
    WordListPublicController,
    WordProgressPublicController,
  ],
})
export class UsersModule {}
