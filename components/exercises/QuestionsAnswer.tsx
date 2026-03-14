import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { QuestionAnswerExercise } from '@/types';

interface Props {
  exercise: QuestionAnswerExercise;
  onAnswer: (correct: boolean) => void;
}

const SUBJECT_PRONOUNS = ['ben', 'sen', 'o', 'biz', 'siz', 'onlar', 'yo', 'i', 'je', 'tu', 'il', 'elle', 'nous', 'vous', 'ils', 'elles', 'he', 'she', 'it', 'we', 'they'];

function stripPronoun(s: string): string {
  const words = s.split(/\s+/);
  if (words.length > 1 && SUBJECT_PRONOUNS.includes(words[0])) {
    return words.slice(1).join(' ');
  }
  return s;
}

function fuzzyMatch(input: string, targets: string[]): boolean {
  const clean = (s: string) => s.toLowerCase().trim().replace(/[.,!?;:'"]/g, '');
  const userClean = clean(input);
  const userStripped = stripPronoun(userClean);

  return targets.some((t) => {
    const targetClean = clean(t);
    if (userClean === targetClean) return true;
    if (userStripped === targetClean || userClean === stripPronoun(targetClean)) return true;
    if (userStripped === stripPronoun(targetClean) && userStripped !== userClean) return true;
    if (userClean.includes(targetClean) || targetClean.includes(userClean)) return true;
    if (targetClean.length > 3) {
      let mismatches = 0;
      const longer = userClean.length >= targetClean.length ? userClean : targetClean;
      const shorter = userClean.length < targetClean.length ? userClean : targetClean;
      if (Math.abs(longer.length - shorter.length) > 2) return false;
      for (let i = 0; i < longer.length; i++) {
        if (longer[i] !== shorter[i]) mismatches++;
      }
      return mismatches <= 2;
    }
    return false;
  });
}

export default function QuestionAnswer({ exercise, onAnswer }: Props) {
  const [userInput, setUserInput] = useState('');
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [shakeAnim] = useState(new Animated.Value(0));

  const handleSubmit = useCallback(() => {
    if (answered || !userInput.trim()) return;
    setAnswered(true);

    const allAcceptable = [exercise.correctAnswer, ...exercise.acceptableAnswers];
    const correct = fuzzyMatch(userInput, allAcceptable);
    setIsCorrect(correct);

    if (correct) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 5, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start();
    }

    setTimeout(() => onAnswer(correct), 1800);
  }, [answered, userInput, exercise, onAnswer, shakeAnim]);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Answer the question</Text>

      <Animated.View
        style={[styles.questionCard, { transform: [{ translateX: shakeAnim }] }]}
      >
        <Text style={styles.questionText}>{exercise.question}</Text>
        <View style={styles.divider} />
        <Text style={styles.translationText}>{exercise.questionTranslation}</Text>
      </Animated.View>

      {exercise.hint && !answered && (
        <View style={styles.hintCard}>
          <Text style={styles.hintText}>{exercise.hint}</Text>
        </View>
      )}

      <TextInput
        style={[
          styles.input,
          answered && isCorrect && styles.inputCorrect,
          answered && !isCorrect && styles.inputWrong,
        ]}
        value={userInput}
        onChangeText={setUserInput}
        placeholder="Type your answer..."
        placeholderTextColor={C.textMuted}
        editable={!answered}
        autoCapitalize="none"
        autoCorrect={false}
        onSubmitEditing={handleSubmit}
        returnKeyType="done"
        testID="qa-input"
      />

      {!answered && (
        <TouchableOpacity
          style={[styles.submitButton, !userInput.trim() && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={!userInput.trim()}
          activeOpacity={0.8}
          testID="qa-submit"
        >
          <Text style={styles.submitText}>Check</Text>
        </TouchableOpacity>
      )}

      {answered && (
        <View style={[styles.resultCard, isCorrect ? styles.resultCorrect : styles.resultWrong]}>
          <Text style={[styles.resultLabel, isCorrect ? styles.resultLabelCorrect : styles.resultLabelWrong]}>
            {isCorrect ? 'Correct!' : 'Not quite'}
          </Text>
          {!isCorrect && (
            <Text style={styles.correctAnswerText}>
              Correct: {exercise.correctAnswer}
            </Text>
          )}
          {!isCorrect && exercise.whyExplanation && (
            <Text style={styles.whyText}>{exercise.whyExplanation}</Text>
          )}
        </View>
      )}
    </View>
  );
}

const C = Colors.dark;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  label: {
    fontSize: 15,
    color: C.textSecondary,
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  questionCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  questionText: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: C.primary,
    textAlign: 'center' as const,
    marginBottom: 14,
    lineHeight: 30,
  },
  divider: {
    height: 1,
    backgroundColor: C.border,
    marginBottom: 12,
  },
  translationText: {
    fontSize: 14,
    color: C.textMuted,
    textAlign: 'center' as const,
    fontStyle: 'italic' as const,
  },
  hintCard: {
    backgroundColor: C.primaryDim,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(212, 164, 76, 0.2)',
  },
  hintText: {
    fontSize: 13,
    color: C.primaryText,
    textAlign: 'center' as const,
  },
  input: {
    backgroundColor: C.card,
    borderRadius: 12,
    padding: 16,
    fontSize: 17,
    color: C.text,
    borderWidth: 2,
    borderColor: C.border,
    marginBottom: 16,
  },
  inputCorrect: {
    borderColor: C.success,
    backgroundColor: C.successDim,
  },
  inputWrong: {
    borderColor: C.error,
    backgroundColor: C.errorDim,
  },
  submitButton: {
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center' as const,
  },
  submitDisabled: {
    opacity: 0.4,
  },
  submitText: {
    fontSize: 17,
    fontWeight: '700' as const,
    color: C.bg,
  },
  resultCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  resultCorrect: {
    backgroundColor: C.successDim,
    borderColor: C.success,
  },
  resultWrong: {
    backgroundColor: C.errorDim,
    borderColor: C.error,
  },
  resultLabel: {
    fontSize: 16,
    fontWeight: '700' as const,
    marginBottom: 6,
  },
  resultLabelCorrect: {
    color: C.success,
  },
  resultLabelWrong: {
    color: C.error,
  },
  correctAnswerText: {
    fontSize: 15,
    color: C.text,
    marginBottom: 6,
  },
  whyText: {
    fontSize: 14,
    color: C.text,
    lineHeight: 20,
    marginTop: 4,
  },
});
