import { User } from '../../auth/entities/user.entity.js';
import { Role } from '../../auth/entities/role.entity.js';
import { Permission } from '../../auth/entities/permission.entity.js';
import { RolePermission } from '../../auth/entities/role-permission.entity.js';
import { UserRole } from '../../auth/entities/user-role.entity.js';
import { UserPermission } from '../../auth/entities/user-permission.entity.js';
import { DeviceSession } from '../../auth/entities/device-session.entity.js';
import { Collocation } from '../../vocabulary/entities/collocation.entity.js';
import { Dictionary } from '../../vocabulary/entities/dictionary.entity.js';
import { Domain } from '../../vocabulary/entities/domain.entity.js';
import { Example } from '../../vocabulary/entities/example.entity.js';
import { Language } from '../../vocabulary/entities/language.entity.js';
import { MeaningDomain } from '../../vocabulary/entities/meaning-domain.entity.js';
import { MeaningProperty } from '../../vocabulary/entities/meaning-property.entity.js';
import { MeaningRelation } from '../../vocabulary/entities/meaning-relation.entity.js';
import { Meaning } from '../../vocabulary/entities/meaning.entity.js';
import { PartOfSpeechPropertyCategory } from '../../vocabulary/entities/part-of-speech-property-category.entity.js';
import { PartOfSpeech } from '../../vocabulary/entities/part-of-speech.entity.js';
import { PronunciationCategory } from '../../vocabulary/entities/pronunciation-category.entity.js';
import { Pronunciation } from '../../vocabulary/entities/pronunciation.entity.js';
import { PropertyCategory } from '../../vocabulary/entities/property-category.entity.js';
import { Property } from '../../vocabulary/entities/property.entity.js';
import { RelationRule } from '../../vocabulary/entities/relation-rule.entity.js';
import { Translation } from '../../vocabulary/entities/translation.entity.js';
import { UserWordProgress } from '../../vocabulary/entities/user-word-progress.entity.js';
import { WordListCategory } from '../../vocabulary/entities/word-list-category.entity.js';
import { WordListItem } from '../../vocabulary/entities/word-list-item.entity.js';
import { WordList } from '../../vocabulary/entities/word-list.entity.js';
import { Word } from '../../vocabulary/entities/word.entity.js';

import { League } from '../../league/entities/league.entity.js';
import { LeagueMember } from '../../league/entities/league-member.entity.js';
import { Duel } from '../../duel/entities/duel.entity.js';
import { Plan } from '../../premium/entities/plan.entity.js';
import { Subscription } from '../../premium/entities/subscription.entity.js';
import { Payment } from '../../premium/entities/payment.entity.js';
import { AiUsage } from '../../ai/entities/ai-usage.entity.js';
import { Mistake } from '../../ai/entities/mistake.entity.js';
import { TranslatorHistory } from '../../ai/entities/translator-history.entity.js';
import { CourseLesson, CourseUnit, LessonProgress, UnitExam } from '../../learn/entities/course.entity.js';
import { ContentItem, ContentProgress, GrammarTopic } from '../../learn/entities/library.entity.js';
import { ActivityDay, CommunityComment, CommunityGroup, CommunityGroupMember, CommunityLike, CommunityPost, JournalEntry, Notification, UserProfile } from '../../learn/entities/social.entity.js';

const Entities = [
  User,
  Role,
  Permission,
  RolePermission,
  UserRole,
  UserPermission,
  DeviceSession,
  Collocation,
  Dictionary,
  Domain,
  Example,
  Language,
  MeaningDomain,
  MeaningProperty,
  MeaningRelation,
  Meaning,
  PartOfSpeechPropertyCategory,
  PartOfSpeech,
  PronunciationCategory,
  Pronunciation,
  PropertyCategory,
  Property,
  RelationRule,
  Translation,
  UserWordProgress,
  WordListCategory,
  WordListItem,
  WordList,
  Word,
  League,
  LeagueMember,
  Duel,
  Plan,
  Subscription,
  Payment,
  AiUsage,
  Mistake,
  TranslatorHistory,
  CourseUnit,
  CourseLesson,
  LessonProgress,
  UnitExam,
  GrammarTopic,
  ContentItem,
  ContentProgress,
  CommunityPost,
  CommunityComment,
  CommunityLike,
  CommunityGroup,
  CommunityGroupMember,
  JournalEntry,
  Notification,
  UserProfile,
  ActivityDay,
];

export default Entities;
