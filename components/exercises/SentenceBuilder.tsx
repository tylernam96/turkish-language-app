import React, { useState, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  PanResponder,
  LayoutChangeEvent,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { SentenceBuilderExercise } from '@/types';

function normalizeWord(word: string): string {
  return word.replace(/[.,!?;:'"]/g, '').toLowerCase();
}

function normalizeForDisplay(word: string): string {
  return word.replace(/[.,!?;:'"]/g, '').toLowerCase();
}

interface Props {
  exercise: SentenceBuilderExercise;
  onAnswer: (correct: boolean) => void;
}

interface WordLayout {
  x: number;
  y: number;
  width: number;
  height: number;
}

export default function SentenceBuilder({ exercise, onAnswer }: Props) {
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [availableWords, setAvailableWords] = useState<string[]>(
    () => [...exercise.words].map(normalizeForDisplay).sort(() => Math.random() - 0.5)
  );
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [shakeAnim] = useState(new Animated.Value(0));
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [swapSource, setSwapSource] = useState<number | null>(null);

  const dragAnim = useRef(new Animated.ValueXY()).current;
  const selectedLayouts = useRef<Record<number, WordLayout>>({});
  const answerAreaRef = useRef<View>(null);

  const dragStateRef = useRef({
    draggingIdx: null as number | null,
    dragOverIdx: null as number | null,
    wordsSnapshot: [] as string[],
  });

  const handleWordTap = useCallback(
    (word: string, index: number) => {
      if (answered) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelectedWords((prev) => [...prev, word]);
      setAvailableWords((prev) => {
        const next = [...prev];
        next.splice(index, 1);
        return next;
      });
    },
    [answered]
  );

  const handleSelectedWordTap = useCallback(
    (word: string, index: number) => {
      if (answered) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      if (swapSource !== null) {
        if (swapSource === index) {
          setSwapSource(null);
          return;
        }
        setSelectedWords((prev) => {
          const next = [...prev];
          const [moved] = next.splice(swapSource, 1);
          next.splice(index, 0, moved);
          return next;
        });
        setSwapSource(null);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        return;
      }

      setSwapSource(index);
    },
    [answered, swapSource]
  );

  const handleRemoveWord = useCallback(
    (word: string, index: number) => {
      if (answered) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSwapSource(null);
      setAvailableWords((prev) => [...prev, word]);
      setSelectedWords((prev) => {
        const next = [...prev];
        next.splice(index, 1);
        return next;
      });
    },
    [answered]
  );

  const panResponders = useMemo(() => {
    const responders: Record<number, ReturnType<typeof PanResponder.create>> = {};
    for (let idx = 0; idx < 20; idx++) {
      responders[idx] = PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return Math.abs(gestureState.dx) > 8 || Math.abs(gestureState.dy) > 8;
        },
        onPanResponderGrant: () => {
          dragStateRef.current.draggingIdx = idx;
          dragStateRef.current.dragOverIdx = null;
          setDraggingIndex(idx);
          setDragOverIndex(null);
          setSwapSource(null);
          dragAnim.setValue({ x: 0, y: 0 });
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        },
        onPanResponderMove: (_, gestureState) => {
          dragAnim.setValue({ x: gestureState.dx, y: gestureState.dy });

          const layouts = selectedLayouts.current;
          const currentLayout = layouts[idx];
          if (!currentLayout) return;

          const dragCenterX = currentLayout.x + currentLayout.width / 2 + gestureState.dx;
          const dragCenterY = currentLayout.y + currentLayout.height / 2 + gestureState.dy;

          let closestIdx: number | null = null;
          let closestDist = Infinity;
          const words = dragStateRef.current.wordsSnapshot;

          for (let i = 0; i < words.length; i++) {
            if (i === idx) continue;
            const layout = layouts[i];
            if (!layout) continue;
            const centerX = layout.x + layout.width / 2;
            const centerY = layout.y + layout.height / 2;
            const dist = Math.sqrt((dragCenterX - centerX) ** 2 + (dragCenterY - centerY) ** 2);
            if (dist < closestDist && dist < layout.width * 1.2) {
              closestDist = dist;
              closestIdx = i;
            }
          }
          dragStateRef.current.dragOverIdx = closestIdx;
          setDragOverIndex(closestIdx);
        },
        onPanResponderRelease: () => {
          const fromIdx = dragStateRef.current.draggingIdx;
          const toIdx = dragStateRef.current.dragOverIdx;

          if (fromIdx !== null && toIdx !== null && fromIdx !== toIdx) {
            setSelectedWords((prev) => {
              const next = [...prev];
              const [moved] = next.splice(fromIdx, 1);
              next.splice(toIdx, 0, moved);
              return next;
            });
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }

          dragStateRef.current.draggingIdx = null;
          dragStateRef.current.dragOverIdx = null;
          setDraggingIndex(null);
          setDragOverIndex(null);
          dragAnim.setValue({ x: 0, y: 0 });
        },
        onPanResponderTerminate: () => {
          dragStateRef.current.draggingIdx = null;
          dragStateRef.current.dragOverIdx = null;
          setDraggingIndex(null);
          setDragOverIndex(null);
          dragAnim.setValue({ x: 0, y: 0 });
        },
      });
    }
    return responders;
  }, [dragAnim]);

  dragStateRef.current.wordsSnapshot = selectedWords;

  const handleSelectedLayout = useCallback((index: number, event: LayoutChangeEvent) => {
    const { x, y, width, height } = event.nativeEvent.layout;
    selectedLayouts.current[index] = { x, y, width, height };
  }, []);

  const handleCheck = useCallback(() => {
    const userAnswer = selectedWords.map(normalizeWord).join(' ');
    const correctNormalized = exercise.correctSentence.split(' ').map(normalizeWord).join(' ');
    const correct = userAnswer === correctNormalized;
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
  }, [selectedWords, exercise.correctSentence, onAnswer, shakeAnim]);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Build the sentence</Text>
      <View style={styles.englishCard}>
        <Text style={styles.englishText}>{exercise.promptSentence}</Text>
      </View>

      <Animated.View
        style={[
          styles.answerArea,
          answered && isCorrect && styles.answerCorrect,
          answered && !isCorrect && styles.answerWrong,
          { transform: [{ translateX: shakeAnim }] },
        ]}
      >
        {selectedWords.length === 0 ? (
          <Text style={styles.placeholder}>Tap words below to build sentence</Text>
        ) : (
          <View ref={answerAreaRef} style={styles.wordRow}>
            {selectedWords.map((word, i) => {
              const isDragging = draggingIndex === i;
              const isDragOver = dragOverIndex === i;
              const responder = panResponders[i];

              return (
                <Animated.View
                  key={`sel-${i}-${word}`}
                  onLayout={(e) => handleSelectedLayout(i, e)}
                  style={[
                    isDragging && {
                      transform: dragAnim.getTranslateTransform(),
                      zIndex: 100,
                      elevation: 10,
                    },
                  ]}
                  {...(responder && !answered && selectedWords.length > 1 ? responder.panHandlers : {})}
                >
                  <TouchableOpacity
                    style={[
                      styles.wordChip,
                      styles.selectedChip,
                      isDragging && styles.draggingChip,
                      isDragOver && styles.dragOverChip,
                      swapSource === i && styles.swapSourceChip,
                    ]}
                    onPress={() => handleSelectedWordTap(word, i)}
                    onLongPress={() => handleRemoveWord(word, i)}
                    disabled={answered || isDragging}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.selectedChipText, isDragging && styles.draggingText, swapSource === i && styles.swapSourceText]}>{word}</Text>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        )}
      </Animated.View>

      {!answered && selectedWords.length > 1 && (
        <Text style={styles.reorderHint}>
          {swapSource !== null ? 'Tap another word to place it there' : 'Drag to reorder, tap to swap, long press to remove'}
        </Text>
      )}

      {answered && !isCorrect && (
        <View style={styles.correctAnswer}>
          <Text style={styles.correctLabel}>Correct answer:</Text>
          <Text style={styles.correctText}>{exercise.correctSentence}</Text>
        </View>
      )}

      <View style={styles.wordBank}>
        {availableWords.map((word, i) => (
          <TouchableOpacity
            key={`avail-${i}-${word}`}
            style={styles.wordChip}
            onPress={() => handleWordTap(word, i)}
            disabled={answered}
            activeOpacity={0.7}
          >
            <Text style={styles.wordChipText}>{word}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {answered && !isCorrect && exercise.whyExplanation && (
        <View style={styles.whyCard}>
          <Text style={styles.whyLabel}>Why?</Text>
          <Text style={styles.whyText}>{exercise.whyExplanation}</Text>
        </View>
      )}

      {!answered && selectedWords.length > 0 && (
        <TouchableOpacity
          style={styles.checkButton}
          onPress={handleCheck}
          activeOpacity={0.8}
          testID="check-button"
        >
          <Text style={styles.checkButtonText}>Check</Text>
        </TouchableOpacity>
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
  englishCard: {
    backgroundColor: C.card,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  englishText: {
    fontSize: 18,
    color: C.text,
    textAlign: 'center' as const,
    fontWeight: '500' as const,
  },
  answerArea: {
    backgroundColor: C.surface,
    borderRadius: 12,
    padding: 16,
    minHeight: 70,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: C.border,
    borderStyle: 'dashed' as const,
    justifyContent: 'center' as const,
  },
  answerCorrect: {
    borderColor: C.success,
    borderStyle: 'solid' as const,
    backgroundColor: C.successDim,
  },
  answerWrong: {
    borderColor: C.error,
    borderStyle: 'solid' as const,
    backgroundColor: C.errorDim,
  },
  placeholder: {
    fontSize: 14,
    color: C.textMuted,
    textAlign: 'center' as const,
  },
  wordRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  wordBank: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 10,
    justifyContent: 'center' as const,
    marginBottom: 24,
  },
  wordChip: {
    backgroundColor: C.card,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: C.borderLight,
  },
  selectedChip: {
    backgroundColor: C.primaryDim,
    borderColor: C.primary,
  },
  draggingChip: {
    backgroundColor: 'rgba(212, 164, 76, 0.3)',
    borderColor: C.primaryText,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  dragOverChip: {
    borderColor: C.accent,
    borderWidth: 2,
    backgroundColor: C.accentDim,
  },
  swapSourceChip: {
    borderColor: C.accent,
    borderWidth: 2,
    backgroundColor: 'rgba(91, 141, 239, 0.15)',
  },
  swapSourceText: {
    color: C.accent,
  },
  wordChipText: {
    fontSize: 16,
    color: C.text,
    fontWeight: '500' as const,
  },
  selectedChipText: {
    fontSize: 16,
    color: C.primaryText,
    fontWeight: '500' as const,
  },
  draggingText: {
    color: C.white,
  },
  reorderHint: {
    fontSize: 12,
    color: C.textMuted,
    textAlign: 'center' as const,
    marginBottom: 16,
    fontStyle: 'italic' as const,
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
  checkButton: {
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center' as const,
  },
  checkButtonText: {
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
