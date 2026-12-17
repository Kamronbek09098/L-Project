export type Page<T> = {
    totalCount: number;
    totalPages: number;
    previousPage: number | null;
    currentPage: number;
    nextPage: number | null;
    data: T[];
};

export type Dictionary = {
    id: number;
    title: string;
    description: string | null;
    sourceLanguageId: number;
    targetLanguageId: number;
    wordCount: number;
    isActive: boolean;
};

export type PartOfSpeech = {
    id: number;
    languageId: number;
    title: string;
    shortTitle: string | null;
    description: string | null;
    position: number;
};

export type PropertyCategory = {
    id: number;
    languageId: number;
    title: string;
    description: string | null;
    isMutuallyExclusive: boolean;
    position: number;
};

export type WordItem = {
    id: number;
    dictionaryId: number;
    partOfSpeechId: number;
    value: string;
    normalizedValue: string;
    level?: string | null;
    translation?: string | null;
};

export type Language = { id: number; title: string; nativeTitle: string; shortCode: string };

export type Pronunciation = {
    id: number;
    categoryId: number;
    category: { id: number; title: string; description: string | null } | null;
    value: string;
    audio: string | null;
};

export type Example = {
    id: number;
    value: string;
    usage: string;
};

export type Translation = {
    id: number;
    dictionaryId: number;
    value: string;
    notes: string | null;
    position: number;
};

export type Property = {
    id: number;
    categoryId: number;
    value: string;
    description: string | null;
    position: number;
};

export type Domain = {
    id: number;
    title: string;
    description: string | null;
};

export type MeaningShort = {
    id: number;
    wordId: number;
    shortValue: string | null;
    value: string;
};

export type Relation = {
    sourceMeaningId: number;
    targetMeaningId: number;
    relationType: string;
    targetMeaning: MeaningShort | null;
};

export type CefrLevel = "a1" | "a2" | "b1" | "b2" | "c1" | "c2";

export type Meaning = {
    id: number;
    wordId: number;
    shortValue: string | null;
    value: string;
    notes: string | null;
    cefrLevel: CefrLevel | null;
    position: number;
    examples: Example[];
    domains: { meaningId: number; domainId: number; domain: Domain | null }[];
    properties: { meaningId: number; propertyId: number; property: Property | null }[];
    relations: Relation[];
    translations: Translation[];
};

export type WordDetail = {
    id: number;
    dictionaryId: number;
    partOfSpeechId: number;
    partOfSpeech: PartOfSpeech | null;
    value: string;
    normalizedValue: string;
    meanings: Meaning[];
    pronunciations: Pronunciation[];
};

export type Collocation = {
    id: number;
    meaningId: number;
    value: string;
    notes: string | null;
    position: number;
};

export type LearningStatus = "new" | "learning" | "mastered";

export type WordProgress = {
    wordId: number;
    value: string;
    dictionaryId: number;
    status: LearningStatus;
};

export type ProgressStats = {
    new: number;
    learning: number;
    mastered: number;
    total: number;
};

export type WordListCategory = {
    id: number;
    userId: number;
    dictionaryId: number;
    parentId: number | null;
    title: string;
    description: string | null;
    listCount: number;
    wordCount: number;
    position: number;
};

export type WordList = {
    id: number;
    categoryId: number;
    title: string;
    description: string | null;
    wordCount: number;
    position: number;
};

export type WordListDetail = WordList & {
    words: WordItem[];
};
