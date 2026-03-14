import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { SuffixAttachExercise } from '@/types';

interface Props {
  exercise: SuffixAttachExercise;
  onAnswer: (correct: boolean) => void;
}

export default function SuffixAttach({ exercise, onAnswer }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);

  const handleSelect = useCallback(
    (option: string) => {
      if (answered) return;
      setSelected(option);
      setAnswered(true);

      const correct = option === exercise.correctAnswer;
      if (correct) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }

      setTimeout(() => onAnswer(correct), 2000);
    },
    [answered, exercise.correctAnswer, onAnswer]
  );

  const getOptionStyle = (option: string) => {
    if (!answered) return styles.option;
    if (option === exercise.correctAnswer) return [styles.option, styles.optionCorrect];
    if (option === selected && option !== exercise.correctAnswer) return [styles.option, styles.optionWrong];
    return [styles.option, styles.optionDimmed];
  };

  const getOptionTextStyle = (option: string) => {
    if (!answered) return styles.optionText;
    if (option === exercise.correctAnswer) return [styles.optionText, styles.correctText];
    if (option === selected && option !== exercise.correctAnswer) return [styles.optionText, styles.wrongText];
    return [styles.optionText, styles.dimmedText];
  };

  const isWrong = answered && selected !== exercise.correctAnswer;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Attach the correct suffix</Text>

      <View style={styles.rootCard}>
        <Text style={styles.rootWord}>{exercise.rootWord}</Text>
        <Text style={styles.rootMeaning}>{exercise.rootMeaning}</Text>
        <View style={styles.instructionBadge}>
          <Text style={styles.instructionText}>{exercise.instruction}</Text>
        </View>
      </View>

      <View style={styles.options}>
        {exercise.options.map((option) => (
          <TouchableOpacity
            key={option}
            style={getOptionStyle(option)}
            onPress={() => handleSelect(option)}
            activeOpacity={0.7}
            disabled={answered}
          >
            <Text style={getOptionTextStyle(option)}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {answered && (
        <View style={styles.explanationCard}>
          <Text style={styles.explanationLabel}>
            {isWrong ? 'Why?' : 'Explanation'}
          </Text>
          <Text style={styles.explanationText}>
            {isWrong && exercise.whyExplanation
              ? exercise.whyExplanation
              : exercise.explanation}
          </Text>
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
  rootCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center' as const,
  },
  rootWord: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: C.primary,
    marginBottom: 8,
  },
  rootMeaning: {
    fontSize: 15,
    color: C.textSecondary,
    marginBottom: 16,
  },
  instructionBadge: {
    backgroundColor: C.accentDim,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(91, 141, 239, 0.2)',
  },
  instructionText: {
    fontSize: 14,
    color: C.accent,
    fontWeight: '600' as const,
  },
  options: {
    gap: 10,
    marginBottom: 16,
  },
  option: {
    backgroundColor: C.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center' as const,
  },
  optionCorrect: {
    backgroundColor: C.successDim,
    borderColor: C.success,
  },
  optionWrong: {
    backgroundColor: C.errorDim,
    borderColor: C.error,
  },
  optionDimmed: {
    opacity: 0.4,
  },
  optionText: {
    fontSize: 18,
    color: C.text,
    fontWeight: '600' as const,
  },
  correctText: {
    color: C.success,
  },
  wrongText: {
    color: C.error,
  },
  dimmedText: {
    color: C.textMuted,
  },
  explanationCard: {
    backgroundColor: C.accentDim,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(91, 141, 239, 0.2)',
  },
  explanationLabel: {
    fontSize: 12,
    color: C.accent,
    fontWeight: '700' as const,
    marginBottom: 6,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8,
  },
  explanationText: {
    fontSize: 14,
    color: C.text,
    lineHeight: 20,
  },
});
