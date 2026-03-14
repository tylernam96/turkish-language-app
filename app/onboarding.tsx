import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { ArrowRight, BookOpen } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { Level, Goal, Language } from '@/types';
import { LANGUAGE_CONFIGS, AVAILABLE_LANGUAGES } from '@/constants/languages';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const LEVELS: { value: Level; label: string; description: string }[] = [
  { value: 'A1', label: 'A1 — Beginner', description: 'Just starting out. Little to no knowledge.' },
  { value: 'A2', label: 'A2 — Elementary', description: 'Can handle basic conversations and simple texts.' },
  { value: 'B1', label: 'B1 — Intermediate', description: 'Can discuss familiar topics and understand main ideas.' },
];

const GOALS: { value: Goal; label: string; emoji: string }[] = [
  { value: 'travel', label: 'Travel', emoji: '✈️' },
  { value: 'daily_life', label: 'Daily Life', emoji: '🏠' },
  { value: 'relationship', label: 'Relationship', emoji: '❤️' },
  { value: 'work', label: 'Work', emoji: '💼' },
  { value: 'general', label: 'General', emoji: '📚' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { completeOnboarding } = useApp();
  const [step, setStep] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState<Language>('turkish');
  const [selectedLevel, setSelectedLevel] = useState<Level>('A1');
  const [selectedGoal, setSelectedGoal] = useState<Goal>('general');
  const slideAnim = useRef(new Animated.Value(0)).current;

  const animateToStep = useCallback(
    (nextStep: number) => {
      Animated.sequence([
        Animated.timing(slideAnim, {
          toValue: -SCREEN_WIDTH,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: SCREEN_WIDTH,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
      setStep(nextStep);
    },
    [slideAnim]
  );

  const handleNext = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (step === 0) {
      animateToStep(1);
    } else if (step === 1) {
      animateToStep(2);
    } else if (step === 2) {
      animateToStep(3);
    } else {
      completeOnboarding(selectedLanguage, selectedLevel, selectedGoal);
      router.replace('/(tabs)/(home)');
    }
  }, [step, selectedLanguage, selectedLevel, selectedGoal, completeOnboarding, router, animateToStep]);

  const langConfig = LANGUAGE_CONFIGS[selectedLanguage];

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.dots}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={[styles.dot, step >= i && styles.dotActive]}
          />
        ))}
      </View>

      <Animated.View
        style={[styles.content, { transform: [{ translateX: slideAnim }] }]}
      >
        {step === 0 && (
          <View style={styles.stepContent}>
            <View style={styles.iconCircle}>
              <BookOpen size={40} color={C.primary} />
            </View>
            <Text style={styles.title}>Language Mastery</Text>
            <Text style={styles.subtitle}>
              Master languages through pattern recognition, sentence building, and spaced repetition.
            </Text>
            <Text style={styles.sectionTitle}>What language do you want to learn?</Text>
            <View style={styles.optionsList}>
              {AVAILABLE_LANGUAGES.map((lang) => {
                const config = LANGUAGE_CONFIGS[lang];
                return (
                  <TouchableOpacity
                    key={lang}
                    style={[
                      styles.levelOption,
                      selectedLanguage === lang && styles.levelOptionSelected,
                    ]}
                    onPress={() => {
                      setSelectedLanguage(lang);
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.langFlag}>{config.flag}</Text>
                    <View style={styles.langInfo}>
                      <Text
                        style={[
                          styles.levelLabel,
                          selectedLanguage === lang && styles.levelLabelSelected,
                        ]}
                      >
                        {config.name}
                      </Text>
                      <Text style={styles.levelDesc}>{config.nativeName}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {step === 1 && (
          <View style={styles.stepContent}>
            <Text style={styles.title}>Your Level</Text>
            <Text style={styles.subtitle}>
              What is your current {langConfig.name} level?
            </Text>
            <View style={styles.optionsList}>
              {LEVELS.map((level) => (
                <TouchableOpacity
                  key={level.value}
                  style={[
                    styles.levelOption,
                    selectedLevel === level.value && styles.levelOptionSelected,
                  ]}
                  onPress={() => {
                    setSelectedLevel(level.value);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.langInfo}>
                    <Text
                      style={[
                        styles.levelLabel,
                        selectedLevel === level.value && styles.levelLabelSelected,
                      ]}
                    >
                      {level.label}
                    </Text>
                    <Text style={styles.levelDesc}>{level.description}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {step === 2 && (
          <View style={styles.stepContent}>
            <Text style={styles.title}>Your Goal</Text>
            <Text style={styles.subtitle}>
              Why are you learning {langConfig.name}? This helps personalize your path.
            </Text>
            <View style={styles.goalsGrid}>
              {GOALS.map((goal) => (
                <TouchableOpacity
                  key={goal.value}
                  style={[
                    styles.goalOption,
                    selectedGoal === goal.value && styles.goalOptionSelected,
                  ]}
                  onPress={() => {
                    setSelectedGoal(goal.value);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.goalEmoji}>{goal.emoji}</Text>
                  <Text
                    style={[
                      styles.goalLabel,
                      selectedGoal === goal.value && styles.goalLabelSelected,
                    ]}
                  >
                    {goal.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {step === 3 && (
          <View style={styles.stepContent}>
            <View style={styles.readyIcon}>
              <Text style={styles.readyEmoji}>{langConfig.flag}</Text>
            </View>
            <Text style={styles.title}>You are all set!</Text>
            <Text style={styles.subtitle}>
              Learning {langConfig.name} at {selectedLevel} level with a focus on{' '}
              {GOALS.find((g) => g.value === selectedGoal)?.label.toLowerCase()}.
              {'\n\n'}Each lesson takes about 5 minutes. Consistency is key.
            </Text>
            <View style={styles.featureList}>
              {[
                'Vocabulary with spaced repetition',
                'Sentence building exercises',
                'Bidirectional translation',
                'Grammar pattern discovery',
                'Error correction drills',
                'Import custom questions via JSON',
              ].map((f, i) => (
                <View key={i} style={styles.featureRow}>
                  <View style={styles.featureDot} />
                  <Text style={styles.featureText}>{f}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </Animated.View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.nextButton}
          onPress={handleNext}
          activeOpacity={0.8}
          testID="onboarding-next"
        >
          <Text style={styles.nextButtonText}>
            {step === 3 ? 'Start Learning' : 'Continue'}
          </Text>
          <ArrowRight size={18} color={C.bg} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const C = Colors.dark;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
  },
  dots: {
    flexDirection: 'row' as const,
    justifyContent: 'center' as const,
    gap: 8,
    paddingTop: 70,
    paddingBottom: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.border,
  },
  dotActive: {
    backgroundColor: C.primary,
    width: 24,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  stepContent: {
    flex: 1,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: C.primaryDim,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 24,
    alignSelf: 'center' as const,
  },
  title: {
    fontSize: 30,
    fontWeight: '700' as const,
    color: C.text,
    textAlign: 'center' as const,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: C.textSecondary,
    textAlign: 'center' as const,
    lineHeight: 23,
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: C.text,
    marginBottom: 14,
  },
  optionsList: {
    gap: 10,
  },
  levelOption: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: C.border,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 14,
  },
  levelOptionSelected: {
    borderColor: C.primary,
    backgroundColor: C.primaryDim,
  },
  langFlag: {
    fontSize: 28,
  },
  langInfo: {
    flex: 1,
  },
  levelLabel: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: C.text,
    marginBottom: 4,
  },
  levelLabelSelected: {
    color: C.primaryText,
  },
  levelDesc: {
    fontSize: 13,
    color: C.textSecondary,
    lineHeight: 18,
  },
  goalsGrid: {
    gap: 10,
  },
  goalOption: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: C.border,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 14,
  },
  goalOptionSelected: {
    borderColor: C.primary,
    backgroundColor: C.primaryDim,
  },
  goalEmoji: {
    fontSize: 24,
  },
  goalLabel: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: C.text,
  },
  goalLabelSelected: {
    color: C.primaryText,
  },
  readyIcon: {
    alignSelf: 'center' as const,
    marginBottom: 20,
  },
  readyEmoji: {
    fontSize: 56,
  },
  featureList: {
    gap: 14,
    paddingHorizontal: 12,
  },
  featureRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  featureDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.primary,
  },
  featureText: {
    fontSize: 15,
    color: C.text,
  },
  footer: {
    padding: 24,
    paddingBottom: 40,
  },
  nextButton: {
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  nextButtonText: {
    fontSize: 17,
    color: C.bg,
    fontWeight: '700' as const,
  },
});
