import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { VocabularyExercise } from '@/types';

interface Props {
  exercise: VocabularyExercise;
  onAnswer: (correct: boolean) => void;
}

export default function VocabularyChoice({ exercise, onAnswer }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [shakeAnim] = useState(new Animated.Value(0));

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
        Animated.sequence([
          Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: 5, duration: 50, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
        ]).start();
      }

      setTimeout(() => onAnswer(correct), 1200);
    },
    [answered, exercise.correctAnswer, onAnswer, shakeAnim]
  );

  const getOptionStyle = (option: string) => {
    if (!answered) return styles.option;
    if (option === exercise.correctAnswer) return [styles.option, styles.optionCorrect];
    if (option === selected && option !== exercise.correctAnswer) return [styles.option, styles.optionWrong];
    return [styles.option, styles.optionDimmed];
  };

  const getOptionTextStyle = (option: string) => {
    if (!answered) return styles.optionText;
    if (option === exercise.correctAnswer) return [styles.optionText, styles.optionTextCorrect];
    if (option === selected && option !== exercise.correctAnswer) return [styles.optionText, styles.optionTextWrong];
    return [styles.optionText, styles.optionTextDimmed];
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>What does this word mean?</Text>
      <Animated.View
        style={[styles.wordCard, { transform: [{ translateX: shakeAnim }] }]}
      >
        <Text style={styles.turkishWord}>{exercise.targetWord}</Text>
        <View style={styles.divider} />
        <Text style={styles.example}>{exercise.exampleSentence}</Text>
      </Animated.View>

      <View style={styles.options}>
        {exercise.options.map((option) => (
          <TouchableOpacity
            key={option}
            style={getOptionStyle(option)}
            onPress={() => handleSelect(option)}
            activeOpacity={0.7}
            disabled={answered}
            testID={`vocab-option-${option}`}
          >
            <Text style={getOptionTextStyle(option)}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {answered && selected !== exercise.correctAnswer && exercise.whyExplanation && (
        <View style={styles.whyCard}>
          <Text style={styles.whyLabel}>Why?</Text>
          <Text style={styles.whyText}>{exercise.whyExplanation}</Text>
        </View>
      )}

      {answered && selected !== exercise.correctAnswer && !exercise.whyExplanation && (
        <View style={styles.whyCard}>
          <Text style={styles.whyLabel}>Correct Answer</Text>
          <Text style={styles.whyText}>
            {exercise.targetWord} means {`"${exercise.correctAnswer}"`}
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
  wordCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 24,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: C.border,
  },
  turkishWord: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: C.primary,
    textAlign: 'center' as const,
    marginBottom: 16,
  },
  divider: {
    height: 1,
    backgroundColor: C.border,
    marginBottom: 12,
  },
  example: {
    fontSize: 15,
    color: C.text,
    textAlign: 'center' as const,
    fontStyle: 'italic' as const,
    marginBottom: 4,
  },
  exampleTranslation: {
    fontSize: 13,
    color: C.textMuted,
    textAlign: 'center' as const,
  },
  whyCard: {
    backgroundColor: C.accentDim,
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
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
  options: {
    gap: 12,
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
    textAlign: 'center' as const,
  },
  optionTextCorrect: {
    color: C.success,
    fontWeight: '600' as const,
  },
  optionTextWrong: {
    color: C.error,
    fontWeight: '600' as const,
  },
  optionTextDimmed: {
    color: C.textMuted,
  },
});
