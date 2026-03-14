import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { BookOpen } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { ReadingComprehensionExercise } from '@/types';

interface Props {
  exercise: ReadingComprehensionExercise;
  onAnswer: (correct: boolean) => void;
}

export default function ReadingComprehension({ exercise, onAnswer }: Props) {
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

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <BookOpen size={16} color={C.accent} />
        <Text style={styles.label}>Read and answer</Text>
      </View>

      <View style={styles.paragraphCard}>
        <Text style={styles.paragraphText}>{exercise.paragraph}</Text>
      </View>

      <Text style={styles.question}>{exercise.question}</Text>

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
            {selected !== exercise.correctAnswer ? 'Why?' : 'Explanation'}
          </Text>
          <Text style={styles.explanationText}>
            {selected !== exercise.correctAnswer && exercise.whyExplanation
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
  labelRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    marginBottom: 16,
  },
  label: {
    fontSize: 15,
    color: C.textSecondary,
    letterSpacing: 0.3,
  },
  paragraphCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: C.border,
    borderLeftWidth: 3,
    borderLeftColor: C.accent,
  },
  paragraphText: {
    fontSize: 16,
    color: C.text,
    lineHeight: 26,
  },
  question: {
    fontSize: 17,
    color: C.text,
    fontWeight: '600' as const,
    marginBottom: 16,
    lineHeight: 24,
  },
  options: {
    gap: 10,
    marginBottom: 16,
  },
  option: {
    backgroundColor: C.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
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
    fontSize: 15,
    color: C.text,
  },
  correctText: {
    color: C.success,
    fontWeight: '600' as const,
  },
  wrongText: {
    color: C.error,
    fontWeight: '600' as const,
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
