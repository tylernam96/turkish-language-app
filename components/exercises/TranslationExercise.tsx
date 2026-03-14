import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { ArrowRight } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { TranslationExercise as TranslationExerciseType } from '@/types';

interface Props {
  exercise: TranslationExerciseType;
  onAnswer: (correct: boolean) => void;
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[.,!?;:'"]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const SUBJECT_PRONOUNS = ['ben', 'sen', 'o', 'biz', 'siz', 'onlar', 'yo', 'i', 'je', 'tu', 'il', 'elle', 'nous', 'vous', 'ils', 'elles', 'he', 'she', 'it', 'we', 'they'];

function stripSubjectPronoun(s: string): string {
  const words = s.split(/\s+/);
  if (words.length > 1 && SUBJECT_PRONOUNS.includes(words[0])) {
    return words.slice(1).join(' ');
  }
  return s;
}

function fuzzyMatch(input: string, correct: string, alternatives: string[]): boolean {
  const normalInput = normalize(input);
  const normalCorrect = normalize(correct);

  if (normalInput === normalCorrect) return true;

  for (const alt of alternatives) {
    if (normalInput === normalize(alt)) return true;
  }

  const strippedInput = stripSubjectPronoun(normalInput);
  const strippedCorrect = stripSubjectPronoun(normalCorrect);
  if (strippedInput === normalCorrect || normalInput === strippedCorrect) return true;
  if (strippedInput === strippedCorrect && strippedInput !== normalInput) return true;

  for (const alt of alternatives) {
    const strippedAlt = stripSubjectPronoun(normalize(alt));
    if (strippedInput === strippedAlt || strippedInput === normalize(alt) || normalInput === strippedAlt) return true;
  }

  const allTargets = [normalCorrect, ...alternatives.map(normalize)];
  for (const target of allTargets) {
    if (normalInput.length > 3 && target.length > 3) {
      const distance = levenshtein(normalInput, target);
      if (distance <= Math.max(1, Math.floor(target.length * 0.15))) return true;
    }
    if (strippedInput.length > 3 && target.length > 3) {
      const distance = levenshtein(strippedInput, target);
      if (distance <= Math.max(1, Math.floor(target.length * 0.15))) return true;
    }
  }

  return false;
}

function levenshtein(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b[i - 1] === a[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

export default function TranslationExerciseComp({ exercise, onAnswer }: Props) {
  const [input, setInput] = useState('');
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [shakeAnim] = useState(new Animated.Value(0));

  const isToTarget = exercise.type === 'translation_to_target';

  const handleSubmit = useCallback(() => {
    if (!input.trim() || answered) return;

    const correct = fuzzyMatch(input, exercise.correctTranslation, exercise.acceptableAnswers);
    setIsCorrect(correct);
    setAnswered(true);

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

    setTimeout(() => onAnswer(correct), 1500);
  }, [input, answered, exercise, onAnswer, shakeAnim]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={120}
    >
      <Text style={styles.label}>{isToTarget ? 'Translate' : 'Translate'}</Text>

      <View style={styles.sourceCard}>
        <Text style={styles.sourceFlag}>{isToTarget ? '📝' : '📝'}</Text>
        <Text style={styles.sourceText}>{exercise.sourceText}</Text>
      </View>

      <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
        <View
          style={[
            styles.inputWrapper,
            answered && isCorrect && styles.inputCorrect,
            answered && !isCorrect && styles.inputWrong,
          ]}
        >
          <Text style={styles.targetFlag}>✏️</Text>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Type your answer..."
            placeholderTextColor={C.textMuted}
            editable={!answered}
            autoCapitalize="none"
            autoCorrect={false}
            onSubmitEditing={handleSubmit}
            returnKeyType="done"
            testID="translation-input"
          />
        </View>
      </Animated.View>

      {answered && !isCorrect && (
        <View style={styles.correctAnswer}>
          <Text style={styles.correctLabel}>Correct answer:</Text>
          <Text style={styles.correctText}>{exercise.correctTranslation}</Text>
        </View>
      )}

      {answered && !isCorrect && exercise.whyExplanation && (
        <View style={styles.whyCard}>
          <Text style={styles.whyLabel}>Why?</Text>
          <Text style={styles.whyText}>{exercise.whyExplanation}</Text>
        </View>
      )}

      {!answered && input.trim().length > 0 && (
        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          activeOpacity={0.8}
          testID="submit-translation"
        >
          <Text style={styles.submitButtonText}>Check</Text>
          <ArrowRight size={18} color={C.bg} />
        </TouchableOpacity>
      )}
    </KeyboardAvoidingView>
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
  sourceCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 14,
  },
  sourceFlag: {
    fontSize: 28,
  },
  sourceText: {
    fontSize: 20,
    color: C.text,
    fontWeight: '600' as const,
    flex: 1,
  },
  inputWrapper: {
    backgroundColor: C.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 16,
    paddingVertical: 4,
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
  targetFlag: {
    fontSize: 24,
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 18,
    color: C.text,
    paddingVertical: 14,
  },
  correctAnswer: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: C.successDim,
    borderRadius: 10,
  },
  correctLabel: {
    fontSize: 12,
    color: C.success,
    marginBottom: 4,
    fontWeight: '600' as const,
  },
  correctText: {
    fontSize: 16,
    color: C.success,
    fontWeight: '500' as const,
  },
  submitButton: {
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  submitButtonText: {
    fontSize: 16,
    color: C.bg,
    fontWeight: '700' as const,
  },
  whyCard: {
    backgroundColor: C.accentDim,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(91, 141, 239, 0.2)',
  },
  whyLabel: {
    fontSize: 12,
    color: C.accent,
    fontWeight: '700' as const,
    marginBottom: 6,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8,
  },
  whyText: {
    fontSize: 14,
    color: C.text,
    lineHeight: 20,
  },
});
