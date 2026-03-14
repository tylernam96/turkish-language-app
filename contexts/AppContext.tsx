import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  UserProfile,
  UserStats,
  WordProgress,
  LessonCompletion,
  MissedQuestion,
  ExerciseResult,
  SkillScores,
  Level,
  Goal,
  Language,
  FlashcardWord,
} from '@/types';
import { getAllLessonsForLanguage } from '@/constants/languageRegistry';

function storageKey(language: Language, suffix: string): string {
  return `${language}_${suffix}`;
}

const PROFILE_KEY = 'app_profile_v2';

const DEFAULT_PROFILE: UserProfile = {
  nativeLanguage: 'English',
  targetLanguage: 'turkish',
  level: 'A1',
  goal: 'general',
  onboardingComplete: false,
};

const DEFAULT_STATS: UserStats = {
  streak: 0,
  lastPracticeDate: '',
  totalCorrect: 0,
  totalAnswered: 0,
};

const DEFAULT_SKILLS: SkillScores = {
  vocabulary: 0,
  grammar: 0,
  comprehension: 0,
  fluency: 0,
  retention: 0,
};

function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

function calculateNextReview(word: WordProgress, correct: boolean): WordProgress {
  const updated = { ...word };
  updated.seenCount += 1;

  if (correct) {
    updated.correctCount += 1;
    updated.interval = Math.max(1, Math.round(updated.interval * updated.easeFactor));
    updated.easeFactor = Math.min(2.5, updated.easeFactor + 0.1);
  } else {
    updated.incorrectCount += 1;
    updated.interval = 1;
    updated.easeFactor = Math.max(1.3, updated.easeFactor - 0.2);
  }

  const next = new Date();
  next.setDate(next.getDate() + updated.interval);
  updated.nextReviewDate = next.toISOString().split('T')[0];

  return updated;
}

function computeSkillScore(correctCount: number, totalCount: number, volume: number): number {
  if (totalCount === 0) return 0;
  const accuracy = correctCount / totalCount;
  const volumeFactor = 1 - Math.exp(-volume / 15);
  const rawScore = accuracy * volumeFactor;
  return Math.round(rawScore * 100) / 10;
}

export const [AppProvider, useApp] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [stats, setStats] = useState<UserStats>(DEFAULT_STATS);
  const [wordProgress, setWordProgress] = useState<Record<string, WordProgress>>({});
  const [lessonProgress, setLessonProgress] = useState<Record<string, LessonCompletion>>({});
  const [missedQuestions, setMissedQuestions] = useState<MissedQuestion[]>([]);
  const [customLessonsJson, setCustomLessonsJson] = useState<string>('');
  const [exerciseResults, setExerciseResults] = useState<ExerciseResult[]>([]);

  const language = profile.targetLanguage;

  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(PROFILE_KEY);
      return stored ? (JSON.parse(stored) as UserProfile) : DEFAULT_PROFILE;
    },
  });

  const statsQuery = useQuery({
    queryKey: ['stats', language],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(storageKey(language, 'stats'));
      return stored ? (JSON.parse(stored) as UserStats) : DEFAULT_STATS;
    },
    enabled: !!language,
  });

  const wordsQuery = useQuery({
    queryKey: ['words', language],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(storageKey(language, 'words'));
      return stored ? (JSON.parse(stored) as Record<string, WordProgress>) : {};
    },
    enabled: !!language,
  });

  const lessonsQuery = useQuery({
    queryKey: ['lessons_progress', language],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(storageKey(language, 'lessons'));
      return stored ? (JSON.parse(stored) as Record<string, LessonCompletion>) : {};
    },
    enabled: !!language,
  });

  const missedQuery = useQuery({
    queryKey: ['missed_questions', language],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(storageKey(language, 'missed'));
      return stored ? (JSON.parse(stored) as MissedQuestion[]) : [];
    },
    enabled: !!language,
  });

  const customLessonsQuery = useQuery({
    queryKey: ['custom_lessons', language],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(storageKey(language, 'custom_lessons'));
      return stored || '';
    },
    enabled: !!language,
  });

  const exerciseResultsQuery = useQuery({
    queryKey: ['exercise_results', language],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(storageKey(language, 'exercise_results'));
      return stored ? (JSON.parse(stored) as ExerciseResult[]) : [];
    },
    enabled: !!language,
  });

  useEffect(() => {
    if (profileQuery.data) setProfile(profileQuery.data);
  }, [profileQuery.data]);

  useEffect(() => {
    if (statsQuery.data) setStats(statsQuery.data);
  }, [statsQuery.data]);

  useEffect(() => {
    if (wordsQuery.data) setWordProgress(wordsQuery.data);
  }, [wordsQuery.data]);

  useEffect(() => {
    if (lessonsQuery.data) setLessonProgress(lessonsQuery.data);
  }, [lessonsQuery.data]);

  useEffect(() => {
    if (missedQuery.data) setMissedQuestions(missedQuery.data);
  }, [missedQuery.data]);

  useEffect(() => {
    if (customLessonsQuery.data !== undefined) setCustomLessonsJson(customLessonsQuery.data);
  }, [customLessonsQuery.data]);

  useEffect(() => {
    if (exerciseResultsQuery.data) setExerciseResults(exerciseResultsQuery.data);
  }, [exerciseResultsQuery.data]);

  const saveProfileMutation = useMutation({
    mutationFn: async (p: UserProfile) => {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(p));
      return p;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profile'] }),
  });

  const saveStatsMutation = useMutation({
    mutationFn: async (s: UserStats) => {
      await AsyncStorage.setItem(storageKey(language, 'stats'), JSON.stringify(s));
      return s;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stats', language] }),
  });

  const saveWordsMutation = useMutation({
    mutationFn: async (w: Record<string, WordProgress>) => {
      await AsyncStorage.setItem(storageKey(language, 'words'), JSON.stringify(w));
      return w;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['words', language] }),
  });

  const saveLessonsMutation = useMutation({
    mutationFn: async (l: Record<string, LessonCompletion>) => {
      await AsyncStorage.setItem(storageKey(language, 'lessons'), JSON.stringify(l));
      return l;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['lessons_progress', language] }),
  });

  const saveMissedMutation = useMutation({
    mutationFn: async (m: MissedQuestion[]) => {
      await AsyncStorage.setItem(storageKey(language, 'missed'), JSON.stringify(m));
      return m;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['missed_questions', language] }),
  });

  const saveCustomLessonsMutation = useMutation({
    mutationFn: async (json: string) => {
      await AsyncStorage.setItem(storageKey(language, 'custom_lessons'), json);
      return json;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['custom_lessons', language] }),
  });

  const saveExerciseResultsMutation = useMutation({
    mutationFn: async (results: ExerciseResult[]) => {
      await AsyncStorage.setItem(storageKey(language, 'exercise_results'), JSON.stringify(results));
      return results;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['exercise_results', language] }),
  });

  const completeOnboarding = useCallback(
    (targetLanguage: Language, level: Level, goal: Goal) => {
      const updated: UserProfile = {
        ...profile,
        targetLanguage,
        level,
        goal,
        onboardingComplete: true,
      };
      setProfile(updated);
      saveProfileMutation.mutate(updated);
    },
    [profile]
  );

  const switchLevel = useCallback(
    (level: Level) => {
      const updated: UserProfile = { ...profile, level };
      setProfile(updated);
      saveProfileMutation.mutate(updated);
    },
    [profile]
  );

  const switchLanguage = useCallback(
    (targetLanguage: Language) => {
      const updated: UserProfile = { ...profile, targetLanguage };
      setProfile(updated);
      saveProfileMutation.mutate(updated);
      setStats(DEFAULT_STATS);
      setWordProgress({});
      setLessonProgress({});
      setMissedQuestions([]);
      setCustomLessonsJson('');
      setExerciseResults([]);
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['words'] });
      queryClient.invalidateQueries({ queryKey: ['lessons_progress'] });
      queryClient.invalidateQueries({ queryKey: ['missed_questions'] });
      queryClient.invalidateQueries({ queryKey: ['custom_lessons'] });
      queryClient.invalidateQueries({ queryKey: ['exercise_results'] });
    },
    [profile, queryClient]
  );

  const updateStreak = useCallback(() => {
    const today = getToday();
    if (stats.lastPracticeDate === today) return stats;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const newStreak =
      stats.lastPracticeDate === yesterdayStr ? stats.streak + 1 : 1;

    const updated: UserStats = {
      ...stats,
      streak: newStreak,
      lastPracticeDate: today,
    };
    setStats(updated);
    saveStatsMutation.mutate(updated);
    return updated;
  }, [stats]);

  const recordExerciseResult = useCallback(
    (exerciseId: string, exerciseType: string, correct: boolean) => {
      const result: ExerciseResult = {
        exerciseId,
        exerciseType,
        correct,
        timestamp: new Date().toISOString(),
      };
      const updated = [...exerciseResults, result].slice(-500);
      setExerciseResults(updated);
      saveExerciseResultsMutation.mutate(updated);
    },
    [exerciseResults]
  );

  const completeLesson = useCallback(
    (lessonId: string, score: number, correctCount: number, totalCount: number) => {
      const currentStats = updateStreak();

      const updatedStats: UserStats = {
        ...currentStats,
        totalCorrect: currentStats.totalCorrect + correctCount,
        totalAnswered: currentStats.totalAnswered + totalCount,
      };
      setStats(updatedStats);
      saveStatsMutation.mutate(updatedStats);

      const existing = lessonProgress[lessonId];
      const updatedLesson: LessonCompletion = {
        lessonId,
        completed: true,
        bestScore: existing ? Math.max(existing.bestScore, score) : score,
        completedAt: new Date().toISOString(),
      };
      const updatedLessons = { ...lessonProgress, [lessonId]: updatedLesson };
      setLessonProgress(updatedLessons);
      saveLessonsMutation.mutate(updatedLessons);
    },
    [stats, lessonProgress]
  );

  const recordWordResult = useCallback(
    (wordId: string, correct: boolean) => {
      const existing: WordProgress = wordProgress[wordId] || {
        wordId,
        seenCount: 0,
        correctCount: 0,
        incorrectCount: 0,
        nextReviewDate: getToday(),
        interval: 1,
        easeFactor: 2.0,
      };

      const updated = calculateNextReview(existing, correct);
      const updatedWords = { ...wordProgress, [wordId]: updated };
      setWordProgress(updatedWords);
      saveWordsMutation.mutate(updatedWords);
    },
    [wordProgress]
  );

  const recordMissedQuestion = useCallback(
    (exerciseId: string, lessonId: string) => {
      const exists = missedQuestions.some((m) => m.exerciseId === exerciseId);
      if (exists) return;
      const updated: MissedQuestion[] = [
        ...missedQuestions,
        { exerciseId, lessonId, timestamp: new Date().toISOString() },
      ];
      setMissedQuestions(updated);
      saveMissedMutation.mutate(updated);
    },
    [missedQuestions]
  );

  const removeMissedQuestion = useCallback(
    (exerciseId: string) => {
      const updated = missedQuestions.filter((m) => m.exerciseId !== exerciseId);
      setMissedQuestions(updated);
      saveMissedMutation.mutate(updated);
    },
    [missedQuestions]
  );

  const saveCustomLessons = useCallback(
    (json: string) => {
      setCustomLessonsJson(json);
      saveCustomLessonsMutation.mutate(json);
    },
    []
  );

  const getWordsForReview = useCallback((): string[] => {
    const today = getToday();
    return Object.values(wordProgress)
      .filter((w) => w.nextReviewDate <= today)
      .sort((a, b) => a.easeFactor - b.easeFactor)
      .map((w) => w.wordId);
  }, [wordProgress]);

  const getWeakWords = useCallback((): string[] => {
    return Object.values(wordProgress)
      .filter((w) => w.incorrectCount > 0 && w.easeFactor < 2.0)
      .sort((a, b) => a.easeFactor - b.easeFactor)
      .map((w) => w.wordId);
  }, [wordProgress]);

  const masteredWordsCount = useMemo(() => {
    return Object.values(wordProgress).filter(
      (w) => w.correctCount >= 3 && w.easeFactor >= 2.0
    ).length;
  }, [wordProgress]);

  const skillScores = useMemo((): SkillScores => {
    if (exerciseResults.length === 0) return DEFAULT_SKILLS;

    const vocabResults = exerciseResults.filter((r) => r.exerciseType === 'vocabulary' || r.exerciseType === 'question_answer');
    const grammarResults = exerciseResults.filter((r) =>
      r.exerciseType === 'grammar_pattern' || r.exerciseType === 'error_correction' ||
      r.exerciseType === 'suffix_chain' || r.exerciseType === 'suffix_attach'
    );
    const compResults = exerciseResults.filter((r) =>
      r.exerciseType === 'reading_comprehension' || r.exerciseType === 'translation_to_native' || r.exerciseType === 'translation_to_target'
    );
    const fluencyResults = exerciseResults.filter((r) =>
      r.exerciseType === 'sentence_builder' || r.exerciseType === 'question_answer'
    );

    const vocabCorrect = vocabResults.filter((r) => r.correct).length;
    const grammarCorrect = grammarResults.filter((r) => r.correct).length;
    const compCorrect = compResults.filter((r) => r.correct).length;
    const fluencyCorrect = fluencyResults.filter((r) => r.correct).length;

    const wordValues = Object.values(wordProgress);
    const avgEase = wordValues.length > 0
      ? wordValues.reduce((sum, w) => sum + w.easeFactor, 0) / wordValues.length
      : 0;
    const retentionVolume = wordValues.filter((w) => w.seenCount >= 2).length;
    const retentionCorrect = wordValues.filter((w) => w.easeFactor >= 2.0 && w.seenCount >= 2).length;

    return {
      vocabulary: computeSkillScore(vocabCorrect, vocabResults.length, vocabResults.length),
      grammar: computeSkillScore(grammarCorrect, grammarResults.length, grammarResults.length),
      comprehension: computeSkillScore(compCorrect, compResults.length, compResults.length),
      fluency: computeSkillScore(fluencyCorrect, fluencyResults.length, fluencyResults.length),
      retention: computeSkillScore(retentionCorrect, Math.max(retentionVolume, 1), retentionVolume),
    };
  }, [exerciseResults, wordProgress]);

  const getFlashcardWords = useCallback((): FlashcardWord[] => {
    const allLessons = getAllLessonsForLanguage(language);
    const words: FlashcardWord[] = [];
    const seen = new Set<string>();

    for (const lesson of allLessons) {
      for (const ex of lesson.exercises) {
        if (ex.type === 'vocabulary' && !seen.has(ex.targetWord)) {
          seen.add(ex.targetWord);
          words.push({
            id: ex.id,
            targetWord: ex.targetWord,
            nativeWord: ex.nativeWord,
            exampleSentence: ex.exampleSentence,
            exampleTranslation: ex.exampleTranslation,
          });
        }
      }
    }

    return words;
  }, [language]);

  const isLoading =
    profileQuery.isLoading ||
    statsQuery.isLoading ||
    wordsQuery.isLoading ||
    lessonsQuery.isLoading ||
    missedQuery.isLoading;

  return {
    profile,
    language,
    stats,
    wordProgress,
    lessonProgress,
    missedQuestions,
    customLessonsJson,
    exerciseResults,
    skillScores,
    isLoading,
    completeOnboarding,
    switchLevel,
    switchLanguage,
    completeLesson,
    recordWordResult,
    recordExerciseResult,
    recordMissedQuestion,
    removeMissedQuestion,
    saveCustomLessons,
    getWordsForReview,
    getWeakWords,
    getFlashcardWords,
    masteredWordsCount,
  };
});
