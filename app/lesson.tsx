import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { X, Trophy, ArrowRight, ArrowLeft, Eye } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { getLessonById } from '@/constants/languageRegistry';
import { useApp } from '@/contexts/AppContext';
import { Exercise, ExerciseOrdering } from '@/types';
import ProgressBar from '@/components/ProgressBar';
import VocabularyChoice from '@/components/exercises/VocabularyChoice';
import SentenceBuilder from '@/components/exercises/SentenceBuilder';
import TranslationExerciseComp from '@/components/exercises/TranslationExercise';
import GrammarPattern from '@/components/exercises/GrammarPattern';
import ErrorCorrection from '@/components/exercises/ErrorCorrection';
import ReadingComprehension from '@/components/exercises/ReadingComprehension';
import SuffixChain from '@/components/exercises/SuffixChain';
import SuffixAttach from '@/components/exercises/SuffixAttach';
import QuestionAnswer from '@/components/exercises/QuestionsAnswer';

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function groupByType(exercises: Exercise[]): Exercise[] {
  const groups: Record<string, Exercise[]> = {};
  for (const ex of exercises) {
    const key = ex.type;
    if (!groups[key]) groups[key] = [];
    groups[key].push(ex);
  }
  const groupKeys = shuffleArray(Object.keys(groups));
  const result: Exercise[] = [];
  for (const key of groupKeys) {
    result.push(...shuffleArray(groups[key]));
  }
  return result;
}

function orderExercises(exercises: Exercise[], ordering?: ExerciseOrdering): Exercise[] {
  if (!ordering || ordering === 'sequential') return exercises;
  if (ordering === 'random') return shuffleArray(exercises);
  if (ordering === 'grouped') return groupByType(exercises);
  return exercises;
}

type ScreenState = 'exercise' | 'summary';

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { completeLesson, recordWordResult, recordExerciseResult, recordMissedQuestion, language, customLessonsJson } = useApp();

  const lesson = useMemo(() => getLessonById(id || '', language, customLessonsJson || undefined), [id, language, customLessonsJson]);
  const exercises = useMemo(() => {
    if (!lesson) return [];
    return orderExercises(lesson.exercises, lesson.ordering);
  }, [lesson]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [screen, setScreen] = useState<ScreenState>('exercise');
  const [fadeAnim] = useState(new Animated.Value(1));
  const [answeredIndices, setAnsweredIndices] = useState<Set<number>>(new Set());
  const [isReviewing, setIsReviewing] = useState(false);

  const progress = exercises.length > 0 ? currentIndex / exercises.length : 0;

  const handleAnswer = useCallback(
    (correct: boolean) => {
      if (isReviewing) return;

      setAnsweredIndices((prev) => new Set(prev).add(currentIndex));
      if (correct) {
        setCorrectCount((c) => c + 1);
      } else if (lesson) {
        const currentEx = exercises[currentIndex];
        if (currentEx) {
          recordMissedQuestion(currentEx.id, lesson.id);
        }
      }

      const currentEx = exercises[currentIndex];
      if (currentEx) {
        recordExerciseResult(currentEx.id, currentEx.type, correct);
      }

      if (lesson) {
        lesson.wordIds.forEach((wordId) => {
          recordWordResult(wordId, correct);
        });
      }

      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      setTimeout(() => {
        if (currentIndex + 1 >= exercises.length) {
          const score = Math.round(
            ((correctCount + (correct ? 1 : 0)) / exercises.length) * 100
          );
          completeLesson(
            lesson?.id || '',
            score,
            correctCount + (correct ? 1 : 0),
            exercises.length
          );
          setScreen('summary');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          setCurrentIndex((i) => i + 1);
        }
      }, 300);
    },
    [currentIndex, correctCount, lesson, completeLesson, recordWordResult, recordExerciseResult, recordMissedQuestion, fadeAnim, exercises, isReviewing]
  );

  const handleGoBack = useCallback(() => {
    if (currentIndex <= 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsReviewing(true);
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
    ]).start();
    setTimeout(() => setCurrentIndex((i) => i - 1), 150);
  }, [currentIndex, fadeAnim]);

  const handleGoForward = useCallback(() => {
    if (!isReviewing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const maxAnswered = Math.max(...Array.from(answeredIndices));
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
    ]).start();
    if (currentIndex + 1 > maxAnswered) {
      setIsReviewing(false);
    }
    setTimeout(() => setCurrentIndex((i) => i + 1), 150);
  }, [isReviewing, currentIndex, answeredIndices, fadeAnim]);

  const isCurrentReview = isReviewing || answeredIndices.has(currentIndex);

  const renderExercise = (exercise: Exercise, reviewing: boolean) => {
    const answerHandler = reviewing ? () => {} : handleAnswer;
    const uniqueKey = `${exercise.id}-${reviewing ? 'review' : 'active'}-${currentIndex}`;
    switch (exercise.type) {
      case 'vocabulary':
        return <VocabularyChoice key={uniqueKey} exercise={exercise} onAnswer={answerHandler} />;
      case 'sentence_builder':
        return <SentenceBuilder key={uniqueKey} exercise={exercise} onAnswer={answerHandler} />;
      case 'translation_to_target':
      case 'translation_to_native':
        return <TranslationExerciseComp key={uniqueKey} exercise={exercise} onAnswer={answerHandler} />;
      case 'grammar_pattern':
        return <GrammarPattern key={uniqueKey} exercise={exercise} onAnswer={answerHandler} />;
      case 'error_correction':
        return <ErrorCorrection key={uniqueKey} exercise={exercise} onAnswer={answerHandler} />;
      case 'reading_comprehension':
        return <ReadingComprehension key={uniqueKey} exercise={exercise} onAnswer={answerHandler} />;
      case 'suffix_chain':
        return <SuffixChain key={uniqueKey} exercise={exercise} onAnswer={answerHandler} />;
      case 'suffix_attach':
        return <SuffixAttach key={uniqueKey} exercise={exercise} onAnswer={answerHandler} />;
      case 'question_answer':
        return <QuestionAnswer key={uniqueKey} exercise={exercise} onAnswer={answerHandler} />;
      default:
        return null;
    }
  };

  if (!lesson) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Lesson not found</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (screen === 'summary') {
    const score = Math.round((correctCount / exercises.length) * 100);
    const perfect = score === 100;

    return (
      <View style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.summaryContainer}>
          <View style={[styles.trophyCircle, perfect && styles.trophyCirclePerfect]}>
            <Trophy size={48} color={perfect ? C.primary : C.textSecondary} />
          </View>

          <Text style={styles.summaryTitle}>
            {perfect ? 'Perfect!' : score >= 70 ? 'Well done!' : 'Keep practicing!'}
          </Text>
          <Text style={styles.summarySubtitle}>{lesson.title} completed</Text>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{score}%</Text>
              <Text style={styles.statLabel}>Accuracy</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {correctCount}/{exercises.length}
              </Text>
              <Text style={styles.statLabel}>Correct</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.continueButton}
            onPress={() => router.back()}
            activeOpacity={0.8}
            testID="continue-button"
          >
            <Text style={styles.continueButtonText}>Continue</Text>
            <ArrowRight size={18} color={C.bg} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const currentExercise = exercises[currentIndex];

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
          testID="close-lesson"
        >
          <X size={22} color={C.textSecondary} />
        </TouchableOpacity>
        <View style={styles.progressWrapper}>
          <ProgressBar progress={progress} height={8} />
        </View>
        <Text style={styles.counter}>
          {currentIndex + 1}/{exercises.length}
        </Text>
      </View>

      <View style={styles.navRow}>
        <TouchableOpacity
          style={[styles.navButton, currentIndex === 0 && styles.navButtonDisabled]}
          onPress={handleGoBack}
          disabled={currentIndex === 0}
          activeOpacity={0.7}
          testID="prev-question"
        >
          <ArrowLeft size={16} color={currentIndex === 0 ? C.textMuted : C.text} />
          <Text style={[styles.navButtonText, currentIndex === 0 && styles.navButtonTextDisabled]}>Previous</Text>
        </TouchableOpacity>

        {isCurrentReview && (
          <View style={styles.reviewBadge}>
            <Eye size={12} color={C.accent} />
            <Text style={styles.reviewBadgeText}>Reviewing</Text>
          </View>
        )}

        {isReviewing && (
          <TouchableOpacity
            style={styles.navButton}
            onPress={handleGoForward}
            activeOpacity={0.7}
            testID="next-question"
          >
            <Text style={styles.navButtonText}>Next</Text>
            <ArrowRight size={16} color={C.text} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentInner}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
          {renderExercise(currentExercise, isCurrentReview)}
        </Animated.View>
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
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    gap: 12,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  progressWrapper: {
    flex: 1,
  },
  counter: {
    fontSize: 13,
    color: C.textSecondary,
    fontWeight: '600' as const,
    minWidth: 36,
    textAlign: 'right' as const,
  },
  navRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 16,
    paddingBottom: 8,
    minHeight: 32,
  },
  navButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  navButtonDisabled: {
    opacity: 0.4,
  },
  navButtonText: {
    fontSize: 13,
    color: C.text,
    fontWeight: '500' as const,
  },
  navButtonTextDisabled: {
    color: C.textMuted,
  },
  reviewBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: C.accentDim,
  },
  reviewBadgeText: {
    fontSize: 11,
    color: C.accent,
    fontWeight: '600' as const,
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 20,
    paddingBottom: 40,
    flexGrow: 1,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 16,
  },
  errorText: {
    fontSize: 18,
    color: C.textSecondary,
  },
  backButton: {
    backgroundColor: C.card,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  backButtonText: {
    fontSize: 15,
    color: C.text,
    fontWeight: '500' as const,
  },
  summaryContainer: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 24,
  },
  trophyCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: C.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: C.border,
  },
  trophyCirclePerfect: {
    borderColor: C.primary,
    backgroundColor: C.primaryDim,
  },
  summaryTitle: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: C.text,
    marginBottom: 8,
  },
  summarySubtitle: {
    fontSize: 16,
    color: C.textSecondary,
    marginBottom: 32,
  },
  statsRow: {
    flexDirection: 'row' as const,
    gap: 12,
    marginBottom: 40,
    width: '100%',
  },
  statCard: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center' as const,
    borderWidth: 1,
    borderColor: C.border,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: C.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: C.textSecondary,
  },
  continueButton: {
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 32,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    width: '100%',
  },
  continueButtonText: {
    fontSize: 17,
    color: C.bg,
    fontWeight: '700' as const,
  },
});
