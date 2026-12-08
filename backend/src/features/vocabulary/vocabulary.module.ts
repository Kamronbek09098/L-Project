import { Module } from '@nestjs/common';
import { LanguagePublicController } from './language/language.public.controller';
import { PartOfSpeechPublicController } from './part-of-speech/part-of-speech.public.controller';
import { PropertyCategoryPublicController } from './property-category/property-category.public.controller';
import { PropertyPublicController } from './property/property.public.controller';
import { DictionaryPublicController } from './dictionary/dictionary.public.controller';
import { WordPublicController } from './word/word.public.controller';
import { MeaningPublicController } from './meaning/meaning.public.controller';
import { ExamplePublicController } from './example/example.public.controller';
import { PronunciationCategoryPublicController } from './pronunciation-category/pronunciation-category.public.controller';
import { PronunciationPublicController } from './pronunciation/pronunciation.public.controller';
import { DomainPublicController } from './domain/domain.public.controller';
import { TranslationPublicController } from './translation/translation.public.controller';
import { WordListCategoryPublicController } from './word-list-category/word-list-category.public.controller';
import { WordListPublicController } from './word-list/word-list.public.controller';
import { RelationRulePublicController } from './relation-rule/relation-rule.public.controller';
import { CollocationPublicController } from './collocation/collocation.public.controller';
import { WordProgressPublicController } from './word-progress/word-progress.public.controller';

@Module({
  controllers: [
    LanguagePublicController,
    PartOfSpeechPublicController,
    PropertyCategoryPublicController,
    PropertyPublicController,
    DictionaryPublicController,
    WordPublicController,
    MeaningPublicController,
    ExamplePublicController,
    PronunciationCategoryPublicController,
    PronunciationPublicController,
    DomainPublicController,
    TranslationPublicController,
    WordListCategoryPublicController,
    WordListPublicController,
    RelationRulePublicController,
    CollocationPublicController,
    WordProgressPublicController,
  ],
})
export class VocabularyModule {}
