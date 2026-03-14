import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';

import { RefreshCw, Brain, Target, CheckCircle2, AlertCircle, Layers } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { getAllLessonsForLanguage } from '@/constants/languageRegistry';
import { LANGUAGE_CONFIGS } from '@/constants/languages';
import { Exercise } from '@/types';
import VocabularyChoice from '@/components/exercises/VocabularyChoice';
import SentenceBuilder from '@/components/exercises/SentenceBuilder';
import TranslationExerciseComp from '@/components/exercises/TranslationExercise';
import GrammarPattern from '@/components/exercises/GrammarPattern';
import ErrorCorrection from '@/components/exercises/ErrorCorrection';
import ReadingComprehension from '@/components/exercises/ReadingComprehension';
import SuffixChain from '@/components/exercises/SuffixChain';
import SuffixAttach from '@/components/exercises/SuffixAttach';
import QuestionAnswer from '@/components/exercises/QuestionsAnswer';
import ProgressBar from '@/components/ProgressBar';
import Flashcard from '@/components/Flashcard';

type PracticeMode = 'general' | 'missed' | 'flashcards';

export default function PracticeScreen() {
  const {
    language,
    getWordsForReview,
    getWeakWords,
    wordProgress,
    recordWordResult,
    recordExerciseResult,
    lessonProgress,
    missedQuestions,
    removeMissedQuestion,
    recordMissedQuestion,
    getFlashcardWords,
  } = useApp();

  const langConfig = LANGUAGE_CONFIGS[language];
  const allLessons = useMemo(() => getAllLessonsForLanguage(language), [language]);

  const [practicing, setPracticing] = useState(false);
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('general');
  const [practiceExercises, setPracticeExercises] = useState<Exercise[]>([]);
  const [practiceExerciseLessonMap, setPracticeExerciseLessonMap] = useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const reviewWords = useMemo(() => getWordsForReview(), [getWordsForReview]);
  const weakWords = useMemo(() => getWeakWords(), [getWeakWords]);
  const flashcardWords = useMemo(() => getFlashcardWords(), [getFlashcardWords]);

  const totalReviewCount = reviewWords.length + weakWords.length;

  const generatePractice = useCallback(() => {
    const allWordIds = new Set([...reviewWords, ...weakWords]);
    const exercises: Exercise[] = [];
    const lessonMap: Record<string, string> = {};

    const completedLessonIds = Object.keys(lessonProgress).filter(
      (id) => lessonProgress[id]?.completed
    );

    for (const lessonId of completedLessonIds) {
      const lesson = allLessons.find((l) => l.id === lessonId);
      if (!lesson) continue;

      const hasRelevantWord = lesson.wordIds.some((wid) => allWordIds.has(wid));
      if (hasRelevantWord || exercises.length < 5) {
        for (const ex of lesson.exercises) {
          exercises.push(ex);
          lessonMap[ex.id] = lesson.id;
        }
      }
    }

    const shuffled = exercises.sort(() => Math.random() - 0.5).slice(0, 30);

    if (shuffled.length === 0) {
      const firstCompletedLesson = allLessons.find(
        (l) => lessonProgress[l.id]?.completed
      );
      if (firstCompletedLesson) {
        const extras = firstCompletedLesson.exercises
          .sort(() => Math.random() - 0.5)
          .slice(0, 10);
        for (const ex of extras) {
          shuffled.push(ex);
          lessonMap[ex.id] = firstCompletedLesson.id;
        }
      }
    }

    return { exercises: shuffled, lessonMap };
  }, [reviewWords, weakWords, lessonProgress, allLessons]);

  const generateMissedPractice = useCallback(() => {
    const exercises: Exercise[] = [];
    const lessonMap: Record<string, string> = {};
    const missedIds = new Set(missedQuestions.map((m) => m.exerciseId));

    for (const lesson of allLessons) {
      for (const ex of lesson.exercises) {
        if (missedIds.has(ex.id)) {
          exercises.push(ex);
          lessonMap[ex.id] = lesson.id;
        }
      }
    }

    const shuffled = exercises.sort(() => Math.random() - 0.5).slice(0, 50);
    return { exercises: shuffled, lessonMap };
  }, [missedQuestions, allLessons]);

  const startPractice = useCallback((mode: PracticeMode) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (mode === 'flashcards') {
      setPracticeMode('flashcards');
      setPracticing(true);
      setFinished(false);
      setCorrectCount(0);
      setCurrentIndex(0);
      return;
    }

    const result = mode === 'missed' ? generateMissedPractice() : generatePractice();
    if (result.exercises.length === 0) return;
    setPracticeExercises(result.exercises);
    setPracticeExerciseLessonMap(result.lessonMap);
    setPracticeMode(mode);
    setCurrentIndex(0);
    setCorrectCount(0);
    setFinished(false);
    setPracticing(true);
  }, [generatePractice, generateMissedPractice]);

  const handleAnswer = useCallback(
    (correct: boolean) => {
      if (correct) setCorrectCount((c) => c + 1);

      const currentEx = practiceExercises[currentIndex];
      if (currentEx) {
        recordExerciseResult(currentEx.id, currentEx.type, correct);

        if (currentEx && 'targetWord' in currentEx) {
          const wordKey = (currentEx as { targetWord: string }).targetWord.toLowerCase().replace(/\s/g, '_');
          recordWordResult(wordKey, correct);
        }

        if (correct && practiceMode === 'missed') {
          removeMissedQuestion(currentEx.id);
        } else if (!correct) {
          const lessonId = practiceExerciseLessonMap[currentEx.id] || '';
          if (lessonId) {
            recordMissedQuestion(currentEx.id, lessonId);
          }
        }
      }

      setTimeout(() => {
        if (currentIndex + 1 >= practiceExercises.length) {
          setFinished(true);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          setCurrentIndex((i) => i + 1);
        }
      }, 300);
    },
    [currentIndex, practiceExercises, recordWordResult, recordExerciseResult, practiceMode, removeMissedQuestion, recordMissedQuestion, practiceExerciseLessonMap]
  );

  const handleFlashcardResult = useCallback((wordId: string, knew: boolean) => {
    const wordKey = wordId.toLowerCase().replace(/\s/g, '_');
    recordWordResult(wordKey, knew);
    if (knew) setCorrectCount((c) => c + 1);
  }, [recordWordResult]);

  const handleFlashcardFinish = useCallback(() => {
    setFinished(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const renderExercise = (exercise: Exercise) => {
    switch (exercise.type) {
      case 'vocabulary':
        return <VocabularyChoice key={exercise.id} exercise={exercise} onAnswer={handleAnswer} />;
      case 'sentence_builder':
        return <SentenceBuilder key={exercise.id} exercise={exercise} onAnswer={handleAnswer} />;
      case 'translation_to_target':
      case 'translation_to_native':
        return <TranslationExerciseComp key={exercise.id} exercise={exercise} onAnswer={handleAnswer} />;
      case 'grammar_pattern':
        return <GrammarPattern key={exercise.id} exercise={exercise} onAnswer={handleAnswer} />;
      case 'error_correction':
        return <ErrorCorrection key={exercise.id} exercise={exercise} onAnswer={handleAnswer} />;
      case 'reading_comprehension':
        return <ReadingComprehension key={exercise.id} exercise={exercise} onAnswer={handleAnswer} />;
      case 'suffix_chain':
        return <SuffixChain key={exercise.id} exercise={exercise} onAnswer={handleAnswer} />;
      case 'suffix_attach':
        return <SuffixAttach key={exercise.id} exercise={exercise} onAnswer={handleAnswer} />;
      case 'question_answer':
        return <QuestionAnswer key={exercise.id} exercise={exercise} onAnswer={handleAnswer} />;
      default:
        return null;
    }
  };

  const completedLessonsCount = Object.values(lessonProgress).filter((l) => l.completed).length;

  const shuffledFlashcardWords = useMemo(
    () => [...flashcardWords].sort(() => Math.random() - 0.5).slice(0, 30),
    [flashcardWords]
  );

  if (practicing && practiceMode === 'flashcards' && finished) {
    return (
      <View style={styles.container}>
        <View style={styles.finishedContainer}>
          <View style={styles.finishedIcon}>
            <Layers size={48} color={C.primary} />
          </View>
          <Text style={styles.finishedTitle}>Flashcards Complete!</Text>
          <Text style={styles.finishedDetail}>
            {correctCount} of {flashcardWords.length} words known
          </Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => {
              setPracticing(false);
              setFinished(false);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (practicing && practiceMode === 'flashcards') {
    if (shuffledFlashcardWords.length === 0) {
      return (
        <View style={styles.container}>
          <View style={styles.finishedContainer}>
            <Text style={styles.finishedTitle}>No vocab words available</Text>
            <Text style={styles.finishedDetail}>Complete some lessons first to build your vocabulary deck.</Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => setPracticing(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryButtonText}>Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <View style={styles.practiceHeader}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => setPracticing(false)}
            activeOpacity={0.7}
          >
            <Text style={styles.cancelText}>End</Text>
          </TouchableOpacity>
          <Text style={styles.flashcardTitle}>Vocab Flashcards</Text>
          <View style={{ width: 50 }} />
        </View>
        <Flashcard
          words={shuffledFlashcardWords}
          language={language}
          onResult={handleFlashcardResult}
          onFinish={handleFlashcardFinish}
        />
      </View>
    );
  }

  if (practicing && finished) {
    const score = practiceExercises.length > 0
      ? Math.round((correctCount / practiceExercises.length) * 100)
      : 0;

    return (
      <View style={styles.container}>
        <View style={styles.finishedContainer}>
          <View style={styles.finishedIcon}>
            <CheckCircle2 size={48} color={C.success} />
          </View>
          <Text style={styles.finishedTitle}>Practice Complete!</Text>
          <Text style={styles.finishedScore}>{score}% accuracy</Text>
          <Text style={styles.finishedDetail}>
            {correctCount} of {practiceExercises.length} correct
          </Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => {
              setPracticing(false);
              setFinished(false);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (practicing) {
    const practiceProgress = practiceExercises.length > 0
      ? currentIndex / practiceExercises.length
      : 0;

    return (
      <View style={styles.container}>
        <View style={styles.practiceHeader}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => setPracticing(false)}
            activeOpacity={0.7}
          >
            <Text style={styles.cancelText}>End</Text>
          </TouchableOpacity>
          <View style={styles.progressWrapper}>
            <ProgressBar progress={practiceProgress} height={6} />
          </View>
          <Text style={styles.counter}>
            {currentIndex + 1}/{practiceExercises.length}
          </Text>
        </View>
        <ScrollView
          style={styles.exerciseScroll}
          contentContainerStyle={styles.exerciseContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {renderExercise(practiceExercises[currentIndex])}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Daily Practice</Text>
          <Text style={styles.headerSubtitle}>
            {langConfig.flag} {langConfig.name} — Review weak areas and reinforce your knowledge
          </Text>
        </View>

        <View style={styles.reviewCard}>
          <View style={styles.reviewIconCircle}>
            <Brain size={28} color={C.accent} />
          </View>
          <Text style={styles.reviewTitle}>Spaced Review</Text>
          <Text style={styles.reviewDesc}>
            {totalReviewCount > 0
              ? `${totalReviewCount} items due for review`
              : 'No items due right now'}
          </Text>

          {completedLessonsCount > 0 ? (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => startPractice('general')}
              activeOpacity={0.8}
              testID="start-practice"
            >
              <RefreshCw size={18} color={C.bg} />
              <Text style={styles.primaryButtonText}>Start Practice</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.noDataCard}>
              <Text style={styles.noDataText}>
                Complete your first {langConfig.name} lesson to unlock practice mode
              </Text>
            </View>
          )}
        </View>

        <View style={styles.flashcardCard}>
          <View style={styles.flashcardIconCircle}>
            <Layers size={28} color={C.primary} />
          </View>
          <Text style={styles.reviewTitle}>Vocab Flashcards</Text>
          <Text style={styles.reviewDesc}>
            {flashcardWords.length > 0
              ? `${flashcardWords.length} words in your deck`
              : 'Complete lessons to build your deck'}
          </Text>
          {flashcardWords.length > 0 && (
            <TouchableOpacity
              style={[styles.primaryButton, styles.flashcardButton]}
              onPress={() => startPractice('flashcards')}
              activeOpacity={0.8}
              testID="start-flashcards"
            >
              <Layers size={18} color={C.bg} />
              <Text style={styles.primaryButtonText}>Start Flashcards</Text>
            </TouchableOpacity>
          )}
        </View>

        {missedQuestions.length > 0 && (
          <View style={styles.missedCard}>
            <View style={styles.missedIconCircle}>
              <AlertCircle size={28} color={C.error} />
            </View>
            <Text style={styles.reviewTitle}>Review Mistakes</Text>
            <Text style={styles.reviewDesc}>
              {missedQuestions.length} question{missedQuestions.length !== 1 ? 's' : ''} you got wrong
            </Text>
            <TouchableOpacity
              style={[styles.primaryButton, styles.missedButton]}
              onPress={() => startPractice('missed')}
              activeOpacity={0.8}
              testID="start-missed-practice"
            >
              <AlertCircle size={18} color={C.bg} />
              <Text style={styles.primaryButtonText}>Review Missed</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Review Stats</Text>

          <View style={styles.statRow}>
            <View style={styles.statCard}>
              <Target size={20} color={C.primary} />
              <Text style={styles.statCardValue}>{reviewWords.length}</Text>
              <Text style={styles.statCardLabel}>Due today</Text>
            </View>
            <View style={styles.statCard}>
              <RefreshCw size={20} color="#EF8C4C" />
              <Text style={styles.statCardValue}>{weakWords.length}</Text>
              <Text style={styles.statCardLabel}>Weak items</Text>
            </View>
          </View>

          <View style={styles.statRow}>
            <View style={styles.statCard}>
              <CheckCircle2 size={20} color={C.success} />
              <Text style={styles.statCardValue}>{Object.keys(wordProgress).length}</Text>
              <Text style={styles.statCardLabel}>Words seen</Text>
            </View>
            <View style={styles.statCard}>
              <Brain size={20} color={C.accent} />
              <Text style={styles.statCardValue}>{completedLessonsCount}</Text>
              <Text style={styles.statCardLabel}>Lessons done</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const C = Colors.dark;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700' as const,
    color: C.text,
    marginBottom: 6,
  },
  headerSubtitle: {
    fontSize: 15,
    color: C.textSecondary,
    lineHeight: 21,
  },
  reviewCard: {
    marginHorizontal: 20,
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center' as const,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 16,
  },
  reviewIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.accentDim,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 16,
  },
  reviewTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: C.text,
    marginBottom: 6,
  },
  reviewDesc: {
    fontSize: 14,
    color: C.textSecondary,
    marginBottom: 20,
  },
  flashcardCard: {
    marginHorizontal: 20,
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center' as const,
    borderWidth: 1,
    borderColor: 'rgba(212, 164, 76, 0.2)',
    marginBottom: 16,
  },
  flashcardIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.primaryDim,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 16,
  },
  flashcardButton: {
    backgroundColor: C.primary,
  },
  missedCard: {
    marginHorizontal: 20,
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center' as const,
    borderWidth: 1,
    borderColor: 'rgba(239, 100, 97, 0.2)',
    marginBottom: 24,
  },
  missedIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.errorDim,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 16,
  },
  missedButton: {
    backgroundColor: C.error,
  },
  primaryButton: {
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 28,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    width: '100%',
  },
  primaryButtonText: {
    fontSize: 16,
    color: C.bg,
    fontWeight: '700' as const,
  },
  noDataCard: {
    backgroundColor: C.surface,
    borderRadius: 10,
    padding: 16,
  },
  noDataText: {
    fontSize: 14,
    color: C.textSecondary,
    textAlign: 'center' as const,
  },
  statsSection: {
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: C.text,
    marginBottom: 14,
  },
  statRow: {
    flexDirection: 'row' as const,
    gap: 10,
    marginBottom: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center' as const,
    borderWidth: 1,
    borderColor: C.border,
    gap: 6,
  },
  statCardValue: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: C.text,
  },
  statCardLabel: {
    fontSize: 12,
    color: C.textSecondary,
  },
  practiceHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 12,
    gap: 12,
  },
  cancelButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: C.card,
    borderRadius: 8,
  },
  cancelText: {
    fontSize: 14,
    color: C.textSecondary,
    fontWeight: '600' as const,
  },
  flashcardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700' as const,
    color: C.text,
    textAlign: 'center' as const,
  },
  progressWrapper: {
    flex: 1,
  },
  counter: {
    fontSize: 13,
    color: C.textSecondary,
    fontWeight: '600' as const,
  },
  exerciseScroll: {
    flex: 1,
  },
  exerciseContent: {
    padding: 20,
    paddingBottom: 40,
    flexGrow: 1,
  },
  finishedContainer: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 24,
  },
  finishedIcon: {
    marginBottom: 20,
  },
  finishedTitle: {
    fontSize: 26,
    fontWeight: '700' as const,
    color: C.text,
    marginBottom: 8,
  },
  finishedScore: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: C.primary,
    marginBottom: 4,
  },
  finishedDetail: {
    fontSize: 15,
    color: C.textSecondary,
    marginBottom: 32,
  },
});
