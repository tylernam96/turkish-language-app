import { Language, Lesson, LessonCategory } from '@/types';
import { turkishLessons, BaseLessonData } from './turkishData';
import { spanishLessons } from './spanishData';
import { frenchLessons } from './frenchData';
import { englishLessons } from './englishData';

function tagLanguage(baseLessons: BaseLessonData[], language: Language): Lesson[] {
  return baseLessons.map((l) => ({ ...l, language }));
}

const languageLessonMap: Record<Language, BaseLessonData[]> = {
  turkish: turkishLessons,
  spanish: spanishLessons,
  french: frenchLessons,
  english: englishLessons,
};

export function getLessonsForLanguage(language: Language): Lesson[] {
  const base = languageLessonMap[language] || [];
  return tagLanguage(base, language);
}

export function getLessonsByLevel(
  language: Language,
  level: string,
  customJson?: string
): Lesson[] {
  const all = getLessonsForLanguage(language);
  const base = all.filter((l) => l.level === level);

  if (customJson) {
    try {
      const custom = JSON.parse(customJson) as Lesson[];
      const customForLevel = custom
        .filter((l) => l.level === level && (l.language === language || !l.language))
        .map((l) => ({ ...l, language, category: l.category || 'Custom' }));
      return [...base, ...customForLevel];
    } catch (e) {
      console.log('Failed to parse custom lessons JSON:', e);
    }
  }
  return base;
}

export function getLessonCategoriesByLevel(
  language: Language,
  level: string,
  customJson?: string
): LessonCategory[] {
  const levelLessons = getLessonsByLevel(language, level, customJson);
  const categoryMap = new Map<string, Lesson[]>();

  for (const lesson of levelLessons) {
    const cat = lesson.category || 'Other';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, []);
    }
    categoryMap.get(cat)!.push(lesson);
  }

  const categories: LessonCategory[] = [];
  categoryMap.forEach((catLessons, name) => {
    categories.push({ name, lessons: catLessons });
  });

  return categories;
}

export function getLessonById(
  id: string,
  language: Language,
  customJson?: string
): Lesson | undefined {
  const all = getLessonsForLanguage(language);
  const found = all.find((l) => l.id === id);
  if (found) return found;

  if (customJson) {
    try {
      const custom = JSON.parse(customJson) as Lesson[];
      const match = custom.find((l) => l.id === id);
      if (match) return { ...match, language };
    } catch (e) {
      console.log('Failed to parse custom lessons JSON:', e);
    }
  }
  return undefined;
}

export function getAllWordIds(language: Language): string[] {
  const all = getLessonsForLanguage(language);
  const ids = new Set<string>();
  all.forEach((l) => l.wordIds.forEach((w) => ids.add(w)));
  return Array.from(ids);
}

export function getAllLessonsForLanguage(language: Language): Lesson[] {
  return getLessonsForLanguage(language);
}
