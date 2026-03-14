import React, { useMemo, useCallback, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useRouter, Redirect } from 'expo-router';
import { Flame, BookOpen, CheckCircle, ChevronRight, ChevronDown, Globe, Check } from 'lucide-react-native';
import CircleProgress from '@/components/CircleProgress';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { getLessonCategoriesByLevel } from '@/constants/languageRegistry';
import { LANGUAGE_CONFIGS, AVAILABLE_LANGUAGES } from '@/constants/languages';
import { useApp } from '@/contexts/AppContext';
import ProgressBar from '@/components/ProgressBar';
import { Level, Language } from '@/types';

const LEVELS: Level[] = ['A1', 'A2', 'B1'];

export default function HomeScreen() {
  const router = useRouter();
  const { profile, language, stats, lessonProgress, isLoading, switchLevel, switchLanguage, customLessonsJson } = useApp();
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);

  const langConfig = LANGUAGE_CONFIGS[language];

  const categories = useMemo(
    () => getLessonCategoriesByLevel(language, profile.level, customLessonsJson || undefined),
    [language, profile.level, customLessonsJson]
  );

  const allLessons = useMemo(
    () => categories.flatMap((c) => c.lessons),
    [categories]
  );

  const completedCount = useMemo(
    () => allLessons.filter((l) => lessonProgress[l.id]?.completed).length,
    [allLessons, lessonProgress]
  );

  const handleLessonPress = useCallback(
    (lessonId: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      router.push({ pathname: '/lesson', params: { id: lessonId } });
    },
    [router]
  );

  const toggleCategory = useCallback((name: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedCategories((prev) => ({ ...prev, [name]: !prev[name] }));
  }, []);

  const handleLevelSwitch = useCallback(
    (level: Level) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      switchLevel(level);
      setExpandedCategories({});
    },
    [switchLevel]
  );

  const handleLanguageSwitch = useCallback(
    (lang: Language) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      switchLanguage(lang);
      setExpandedCategories({});
      setShowLanguagePicker(false);
    },
    [switchLanguage]
  );

  if (!isLoading && !profile.onboardingComplete) {
    return <Redirect href="/onboarding" />;
  }

  const levelProgress = allLessons.length > 0 ? completedCount / allLessons.length : 0;

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerSection}>
          <View style={styles.greetingRow}>
            <Text style={styles.greetingText}>{langConfig.greeting}</Text>
            <TouchableOpacity
              style={styles.langButton}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowLanguagePicker(!showLanguagePicker);
              }}
              activeOpacity={0.7}
              testID="language-picker-toggle"
            >
              <Text style={styles.langButtonFlag}>{langConfig.flag}</Text>
              <Globe size={14} color={C.textSecondary} />
            </TouchableOpacity>
          </View>

          {showLanguagePicker && (
            <View style={styles.languagePicker}>
              {AVAILABLE_LANGUAGES.map((lang) => {
                const config = LANGUAGE_CONFIGS[lang];
                const isActive = lang === language;
                return (
                  <TouchableOpacity
                    key={lang}
                    style={[styles.langPickerItem, isActive && styles.langPickerItemActive]}
                    onPress={() => handleLanguageSwitch(lang)}
                    activeOpacity={0.7}
                    testID={`lang-pick-${lang}`}
                  >
                    <Text style={styles.langPickerFlag}>{config.flag}</Text>
                    <Text style={[styles.langPickerName, isActive && styles.langPickerNameActive]}>
                      {config.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <View style={styles.levelSelector}>
            {LEVELS.map((level) => (
              <TouchableOpacity
                key={level}
                style={[
                  styles.levelTab,
                  profile.level === level && styles.levelTabActive,
                ]}
                onPress={() => handleLevelSwitch(level)}
                activeOpacity={0.7}
                testID={`level-tab-${level}`}
              >
                <Text
                  style={[
                    styles.levelTabText,
                    profile.level === level && styles.levelTabTextActive,
                  ]}
                >
                  {level}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.statsBar}>
            <View style={styles.statItem}>
              <Flame size={16} color="#EF8C4C" />
              <Text style={styles.statValue}>{stats.streak}</Text>
              <Text style={styles.statLabel}>Streak</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <BookOpen size={16} color={C.accent} />
              <Text style={styles.statValue}>{completedCount}</Text>
              <Text style={styles.statLabel}>Done</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <CheckCircle size={16} color={C.success} />
              <Text style={styles.statValue}>{allLessons.length}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
          </View>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>{profile.level} Progress</Text>
            <Text style={styles.progressPercent}>{Math.round(levelProgress * 100)}%</Text>
          </View>
          <ProgressBar progress={levelProgress} height={8} />
        </View>

        <View style={styles.lessonsSection}>
          {categories.map((category) => {
            const isExpanded = expandedCategories[category.name] ?? false;
            const catCompleted = category.lessons.filter(
              (l) => lessonProgress[l.id]?.completed
            ).length;
            const allCatCompleted = catCompleted === category.lessons.length;

            return (
              <View key={category.name} style={styles.categoryContainer}>
                <TouchableOpacity
                  style={[
                    styles.categoryHeader,
                    allCatCompleted && styles.categoryHeaderCompleted,
                  ]}
                  onPress={() => toggleCategory(category.name)}
                  activeOpacity={0.7}
                  testID={`category-${category.name}`}
                >
                  <View style={styles.categoryLeft}>
                    <View style={styles.circleWrap}>
                      <CircleProgress
                        progress={category.lessons.length > 0 ? catCompleted / category.lessons.length : 0}
                        size={36}
                        strokeWidth={3}
                      />
                      {allCatCompleted && (
                        <View style={styles.circleCheck}>
                          <Check size={14} color={C.success} strokeWidth={3} />
                        </View>
                      )}
                    </View>
                    <View style={styles.categoryInfo}>
                      <Text style={styles.categoryName}>{category.name}</Text>
                      <Text style={styles.categoryCount}>
                        {catCompleted}/{category.lessons.length} lessons
                      </Text>
                    </View>
                  </View>
                  {isExpanded ? (
                    <ChevronDown size={18} color={C.textMuted} />
                  ) : (
                    <ChevronRight size={18} color={C.textMuted} />
                  )}
                </TouchableOpacity>

                {isExpanded &&
                  category.lessons.map((lesson) => {
                    const completed = lessonProgress[lesson.id]?.completed;
                    const score = lessonProgress[lesson.id]?.bestScore;

                    return (
                      <TouchableOpacity
                        key={lesson.id}
                        style={[
                          styles.lessonCard,
                          completed && styles.lessonCardCompleted,
                        ]}
                        onPress={() => handleLessonPress(lesson.id)}
                        activeOpacity={0.7}
                        testID={`lesson-${lesson.id}`}
                      >
                        <View style={styles.lessonLeft}>
                          <View
                            style={[
                              styles.lessonIcon,
                              completed && styles.lessonIconCompleted,
                            ]}
                          >
                            {completed ? (
                              <CheckCircle size={18} color={C.success} />
                            ) : (
                              <View style={styles.lessonDot} />
                            )}
                          </View>

                          <View style={styles.lessonInfo}>
                            <Text style={styles.lessonTitle}>
                              {lesson.title}
                            </Text>
                            <Text style={styles.lessonTitleTarget}>{lesson.titleTarget}</Text>
                            <Text style={styles.lessonDesc}>
                              {lesson.description}
                            </Text>
                            {completed && score !== undefined && (
                              <Text style={styles.lessonScore}>Best: {score}%</Text>
                            )}
                          </View>
                        </View>

                        <ChevronRight size={16} color={completed ? C.success : C.textMuted} />
                      </TouchableOpacity>
                    );
                  })}
              </View>
            );
          })}

          {allLessons.length === 0 && (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No lessons available for {langConfig.name} {profile.level} yet.{'\n'}Use JSON Import on the Progress tab to add custom lessons.
              </Text>
            </View>
          )}
        </View>

        {profile.level !== 'B1' && completedCount === allLessons.length && allLessons.length > 0 && (
          <View style={styles.nextLevelCard}>
            <Text style={styles.nextLevelText}>
              Level {profile.level} complete! Tap a higher level to continue.
            </Text>
          </View>
        )}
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  headerSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  greetingRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 16,
  },
  greetingText: {
    fontSize: 26,
    fontWeight: '700' as const,
    color: C.text,
  },
  langButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: C.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: C.border,
  },
  langButtonFlag: {
    fontSize: 20,
  },
  languagePicker: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 6,
  },
  langPickerItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  langPickerItemActive: {
    backgroundColor: C.primaryDim,
    borderColor: 'rgba(212, 164, 76, 0.3)',
  },
  langPickerFlag: {
    fontSize: 18,
  },
  langPickerName: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: C.textSecondary,
  },
  langPickerNameActive: {
    color: C.primary,
  },
  levelSelector: {
    flexDirection: 'row' as const,
    backgroundColor: C.card,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  levelTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center' as const,
    borderRadius: 10,
  },
  levelTabActive: {
    backgroundColor: C.primaryDim,
    borderWidth: 1,
    borderColor: 'rgba(212, 164, 76, 0.3)',
  },
  levelTabText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: C.textMuted,
  },
  levelTabTextActive: {
    color: C.primary,
    fontWeight: '700' as const,
  },
  statsBar: {
    flexDirection: 'row' as const,
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
  },
  statItem: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: C.text,
  },
  statLabel: {
    fontSize: 12,
    color: C.textSecondary,
  },
  statDivider: {
    width: 1,
    backgroundColor: C.border,
    marginHorizontal: 4,
  },
  progressSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  progressHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 10,
  },
  progressTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: C.textSecondary,
  },
  progressPercent: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: C.primary,
  },
  lessonsSection: {
    paddingHorizontal: 20,
  },
  categoryContainer: {
    marginBottom: 8,
  },
  categoryHeader: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    borderWidth: 1,
    borderColor: C.border,
  },
  categoryHeaderCompleted: {
    borderColor: 'rgba(61, 214, 140, 0.2)',
  },
  categoryLeft: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    flex: 1,
  },
  circleWrap: {
    width: 36,
    height: 36,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  circleCheck: {
    position: 'absolute' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: C.text,
  },
  categoryCount: {
    fontSize: 12,
    color: C.textSecondary,
    marginTop: 2,
  },
  lessonCard: {
    backgroundColor: C.surface,
    borderRadius: 12,
    padding: 14,
    marginTop: 6,
    marginLeft: 20,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  lessonCardCompleted: {
    borderColor: 'rgba(61, 214, 140, 0.15)',
  },
  lessonLeft: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    flex: 1,
    gap: 12,
  },
  lessonIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: C.border,
  },
  lessonIconCompleted: {
    backgroundColor: C.successDim,
    borderColor: C.success,
  },
  lessonDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.textMuted,
  },
  lessonInfo: {
    flex: 1,
  },
  lessonTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: C.text,
    marginBottom: 1,
  },
  lessonTitleTarget: {
    fontSize: 12,
    color: C.primary,
    marginBottom: 2,
  },
  lessonDesc: {
    fontSize: 12,
    color: C.textSecondary,
  },
  lessonScore: {
    fontSize: 11,
    color: C.success,
    fontWeight: '600' as const,
    marginTop: 2,
  },
  emptyCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center' as const,
    borderWidth: 1,
    borderColor: C.border,
  },
  emptyText: {
    fontSize: 15,
    color: C.textSecondary,
    textAlign: 'center' as const,
    lineHeight: 22,
  },
  nextLevelCard: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: C.primaryDim,
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(212, 164, 76, 0.3)',
  },
  nextLevelText: {
    fontSize: 15,
    color: C.primaryText,
    textAlign: 'center' as const,
    lineHeight: 22,
  },
});
