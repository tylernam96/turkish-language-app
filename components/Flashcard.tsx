import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  PanResponder,
} from 'react-native';
import { RotateCcw, ThumbsUp, ThumbsDown, Volume2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import Colors from '@/constants/colors';
import { FlashcardWord, Language } from '@/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;

interface Props {
  words: FlashcardWord[];
  language: Language;
  onResult: (wordId: string, knew: boolean) => void;
  onFinish: () => void;
}

const SPEECH_LANG_MAP: Record<Language, string> = {
  turkish: 'tr-TR',
  spanish: 'es-ES',
  french: 'fr-FR',
  english: 'en-US',
};

export default function Flashcard({ words, language, onResult, onFinish }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knewCount, setKnewCount] = useState(0);
  const flipAnim = useRef(new Animated.Value(0)).current;
  const panX = useRef(new Animated.Value(0)).current;
  const panY = useRef(new Animated.Value(0)).current;

  const currentWord = words[currentIndex];

  const flipCard = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const toValue = flipped ? 0 : 1;
    Animated.spring(flipAnim, {
      toValue,
      friction: 8,
      tension: 60,
      useNativeDriver: true,
    }).start();
    setFlipped(!flipped);
  }, [flipped, flipAnim]);

  const handleSpeak = useCallback(() => {
    if (!currentWord) return;
    Speech.speak(currentWord.targetWord, {
      language: SPEECH_LANG_MAP[language],
      rate: 0.85,
    });
  }, [currentWord, language]);

  const goNext = useCallback((knew: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (knew) setKnewCount((c) => c + 1);
    onResult(currentWord.id, knew);

    Animated.timing(panX, { toValue: knew ? SCREEN_WIDTH : -SCREEN_WIDTH, duration: 200, useNativeDriver: true }).start(() => {
      panX.setValue(0);
      panY.setValue(0);
      flipAnim.setValue(0);
      setFlipped(false);

      if (currentIndex + 1 >= words.length) {
        onFinish();
      } else {
        setCurrentIndex((i) => i + 1);
      }
    });
  }, [currentIndex, words.length, currentWord, onResult, onFinish, panX, panY, flipAnim]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 15,
      onPanResponderMove: (_, gs) => {
        panX.setValue(gs.dx);
        panY.setValue(gs.dy * 0.3);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dx > SWIPE_THRESHOLD) {
          goNext(true);
        } else if (gs.dx < -SWIPE_THRESHOLD) {
          goNext(false);
        } else {
          Animated.spring(panX, { toValue: 0, useNativeDriver: true }).start();
          Animated.spring(panY, { toValue: 0, useNativeDriver: true }).start();
        }
      },
    })
  ).current;

  if (!currentWord) return null;

  const frontRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });
  const backRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  const cardRotation = panX.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ['-8deg', '0deg', '8deg'],
  });

  return (
    <View style={styles.container}>
      <View style={styles.progressRow}>
        <Text style={styles.progressText}>
          {currentIndex + 1} / {words.length}
        </Text>
        <Text style={styles.knewText}>{knewCount} known</Text>
      </View>

      <View style={styles.cardArea}>
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.cardWrapper,
            {
              transform: [
                { translateX: panX },
                { translateY: panY },
                { rotate: cardRotation },
              ],
            },
          ]}
        >
          <TouchableOpacity activeOpacity={0.95} onPress={flipCard} style={styles.cardTouchable}>
            <Animated.View
              style={[
                styles.card,
                styles.cardFront,
                { transform: [{ rotateY: frontRotate }], backfaceVisibility: 'hidden' as const },
              ]}
            >
              <Text style={styles.cardLabel}>Tap to flip</Text>
              <Text style={styles.cardWord}>{currentWord.targetWord}</Text>
              {currentWord.exampleSentence && (
                <Text style={styles.cardExample}>{currentWord.exampleSentence}</Text>
              )}
              <TouchableOpacity style={styles.speakButton} onPress={handleSpeak}>
                <Volume2 size={20} color={C.accent} />
              </TouchableOpacity>
            </Animated.View>

            <Animated.View
              style={[
                styles.card,
                styles.cardBack,
                { transform: [{ rotateY: backRotate }], backfaceVisibility: 'hidden' as const, position: 'absolute' as const },
              ]}
            >
              <Text style={styles.cardLabel}>Translation</Text>
              <Text style={styles.cardTranslation}>{currentWord.nativeWord}</Text>
              {currentWord.exampleTranslation && (
                <Text style={styles.cardExampleBack}>{currentWord.exampleTranslation}</Text>
              )}
            </Animated.View>
          </TouchableOpacity>
        </Animated.View>

        <View style={styles.swipeHints}>
          <Text style={styles.swipeHintLeft}>{'Swipe left: Don\'t know'}</Text>
          <Text style={styles.swipeHintRight}>Swipe right: Know it</Text>
        </View>
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={[styles.actionButton, styles.dontKnowButton]}
          onPress={() => goNext(false)}
          activeOpacity={0.8}
          testID="flashcard-dont-know"
        >
          <ThumbsDown size={20} color={C.error} />
          <Text style={styles.dontKnowText}>{'Don\'t Know'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.flipButton}
          onPress={flipCard}
          activeOpacity={0.8}
          testID="flashcard-flip"
        >
          <RotateCcw size={20} color={C.text} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.knowButton]}
          onPress={() => goNext(true)}
          activeOpacity={0.8}
          testID="flashcard-know"
        >
          <ThumbsUp size={20} color={C.success} />
          <Text style={styles.knowText}>Know It</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const C = Colors.dark;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  progressText: {
    fontSize: 14,
    color: C.textSecondary,
    fontWeight: '600' as const,
  },
  knewText: {
    fontSize: 14,
    color: C.success,
    fontWeight: '600' as const,
  },
  cardArea: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 24,
  },
  cardWrapper: {
    width: '100%',
    maxWidth: 340,
    height: 280,
  },
  cardTouchable: {
    width: '100%',
    height: '100%',
  },
  card: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
  },
  cardFront: {
    backgroundColor: C.card,
    borderColor: C.border,
  },
  cardBack: {
    backgroundColor: '#1A2438',
    borderColor: 'rgba(91, 141, 239, 0.3)',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  cardLabel: {
    fontSize: 12,
    color: C.textMuted,
    textTransform: 'uppercase' as const,
    letterSpacing: 1,
    marginBottom: 16,
  },
  cardWord: {
    fontSize: 34,
    fontWeight: '700' as const,
    color: C.primary,
    textAlign: 'center' as const,
    marginBottom: 16,
  },
  cardExample: {
    fontSize: 14,
    color: C.textSecondary,
    textAlign: 'center' as const,
    fontStyle: 'italic' as const,
    lineHeight: 20,
  },
  speakButton: {
    position: 'absolute' as const,
    bottom: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.accentDim,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  cardTranslation: {
    fontSize: 30,
    fontWeight: '700' as const,
    color: C.accent,
    textAlign: 'center' as const,
    marginBottom: 16,
  },
  cardExampleBack: {
    fontSize: 14,
    color: C.textSecondary,
    textAlign: 'center' as const,
    fontStyle: 'italic' as const,
    lineHeight: 20,
  },
  swipeHints: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    width: '100%',
    maxWidth: 340,
    marginTop: 12,
    paddingHorizontal: 4,
  },
  swipeHintLeft: {
    fontSize: 11,
    color: C.textMuted,
  },
  swipeHintRight: {
    fontSize: 11,
    color: C.textMuted,
  },
  buttonRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  actionButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  dontKnowButton: {
    backgroundColor: C.errorDim,
    borderColor: 'rgba(239, 100, 97, 0.3)',
  },
  knowButton: {
    backgroundColor: C.successDim,
    borderColor: 'rgba(61, 214, 140, 0.3)',
  },
  dontKnowText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: C.error,
  },
  knowText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: C.success,
  },
  flipButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: C.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: C.border,
  },
});
