import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { AlertTriangle } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { ErrorCorrectionExercise } from '@/types';

interface Props {
  exercise: ErrorCorrectionExercise;
  onAnswer: (correct: boolean) => void;
}

export default function ErrorCorrection({ exercise, onAnswer }: Props) {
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

      setTimeout(() => onAnswer(correct), 1800);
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
      <Text style={styles.label}>Find the correct sentence</Text>

      <View style={styles.errorCard}>
        <View style={styles.errorHeader}>
          <AlertTriangle size={18} color={C.error} />
          <Text style={styles.errorHeaderText}>Incorrect sentence</Text>
        </View>
        <Text style={styles.errorSentence}>{exercise.incorrectSentence}</Text>
      </View>

      <Text style={styles.pickLabel}>Pick the correct version:</Text>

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
          <Text style={styles.explanationLabel}>Why?</Text>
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
  label: {
    fontSize: 15,
    color: C.textSecondary,
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  errorCard: {
    backgroundColor: C.errorDim,
    borderRadius: 14,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(239, 100, 97, 0.25)',
  },
  errorHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    marginBottom: 12,
  },
  errorHeaderText: {
    fontSize: 13,
    color: C.error,
    fontWeight: '600' as const,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  errorSentence: {
    fontSize: 20,
    color: C.text,
    fontWeight: '600' as const,
    textDecorationLine: 'line-through' as const,
    textDecorationColor: C.error,
  },
  pickLabel: {
    fontSize: 15,
    color: C.text,
    fontWeight: '500' as const,
    marginBottom: 12,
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
    fontSize: 16,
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
