import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { Flame, BookOpen, Award, Target, TrendingUp, Upload, CheckCircle2 } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { getAllLessonsForLanguage, getAllWordIds } from '@/constants/languageRegistry';
import { LANGUAGE_CONFIGS } from '@/constants/languages';
import ProgressBar from '@/components/ProgressBar';
import RadarChart from '@/components/RadarChart';
import * as Haptics from 'expo-haptics';

export default function ProgressScreen() {
  const { profile, language, stats, wordProgress, lessonProgress, masteredWordsCount, customLessonsJson, saveCustomLessons, skillScores } = useApp();
  const [showJsonImport, setShowJsonImport] = useState(false);
  const [jsonInput, setJsonInput] = useState(customLessonsJson);
  const [jsonStatus, setJsonStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const langConfig = LANGUAGE_CONFIGS[language];
  const allLessons = useMemo(() => getAllLessonsForLanguage(language), [language]);
  const allWordIdsList = useMemo(() => getAllWordIds(language), [language]);
  const totalWords = allWordIdsList.length;

  const completedLessons = useMemo(
    () => Object.values(lessonProgress).filter((l) => l.completed).length,
    [lessonProgress]
  );

  const accuracy = stats.totalAnswered > 0
    ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
    : 0;

  const levelLessons = useMemo(
    () => allLessons.filter((l) => l.level === profile.level),
    [allLessons, profile.level]
  );
  const levelCompleted = levelLessons.filter((l) => lessonProgress[l.id]?.completed).length;
  const levelProgress = levelLessons.length > 0 ? levelCompleted / levelLessons.length : 0;

  const wordsSeen = Object.keys(wordProgress).length;
  const wordsProgress = totalWords > 0 ? wordsSeen / totalWords : 0;
  const masteryProgress = totalWords > 0 ? masteredWordsCount / totalWords : 0;

  const handleSaveJson = useCallback(() => {
    try {
      if (jsonInput.trim()) {
        const parsed = JSON.parse(jsonInput.trim());
        if (!Array.isArray(parsed)) {
          throw new Error('JSON must be an array of lesson objects');
        }
      }
      saveCustomLessons(jsonInput.trim());
      setJsonStatus('success');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => setJsonStatus('idle'), 2000);
    } catch (e: unknown) {
      setJsonStatus('error');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message = e instanceof Error ? e.message : 'Invalid JSON';
      Alert.alert('Invalid JSON', message);
      setTimeout(() => setJsonStatus('idle'), 2000);
    }
  }, [jsonInput, saveCustomLessons]);

  const hasSkillData = skillScores.vocabulary > 0 || skillScores.grammar > 0 || skillScores.comprehension > 0 || skillScores.fluency > 0 || skillScores.retention > 0;

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Progress</Text>
          <View style={styles.headerBadges}>
            <View style={styles.langBadge}>
              <Text style={styles.langBadgeText}>{langConfig.flag} {langConfig.name}</Text>
            </View>
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>{profile.level}</Text>
            </View>
          </View>
        </View>

        <View style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View style={styles.heroItem}>
              <View style={[styles.heroIconWrap, { backgroundColor: 'rgba(239, 140, 76, 0.12)' }]}>
                <Flame size={22} color="#EF8C4C" />
              </View>
              <Text style={styles.heroValue}>{stats.streak}</Text>
              <Text style={styles.heroLabel}>Day Streak</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroItem}>
              <View style={[styles.heroIconWrap, { backgroundColor: C.accentDim }]}>
                <Target size={22} color={C.accent} />
              </View>
              <Text style={styles.heroValue}>{accuracy}%</Text>
              <Text style={styles.heroLabel}>Accuracy</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroItem}>
              <View style={[styles.heroIconWrap, { backgroundColor: C.successDim }]}>
                <Award size={22} color={C.success} />
              </View>
              <Text style={styles.heroValue}>{masteredWordsCount}</Text>
              <Text style={styles.heroLabel}>Mastered</Text>
            </View>
          </View>
        </View>

        {hasSkillData && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Skill Radar</Text>
            <View style={styles.radarCard}>
              <RadarChart scores={skillScores} size={260} />
              <View style={styles.radarLegend}>
                <Text style={styles.radarLegendText}>
                  Score = Accuracy x Volume Factor (0-10 scale). Higher volume + accuracy = higher score. Early gains are easy, mastery requires sustained effort.
                </Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Level Progress</Text>
          <View style={styles.progressCard}>
            <View style={styles.progressRow}>
              <Text style={styles.progressLabel}>{profile.level} Lessons</Text>
              <Text style={styles.progressValue}>{levelCompleted}/{levelLessons.length}</Text>
            </View>
            <ProgressBar progress={levelProgress} height={8} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Vocabulary</Text>
          <View style={styles.progressCard}>
            <View style={styles.progressRow}>
              <View style={styles.progressLabelRow}>
                <BookOpen size={14} color={C.textSecondary} />
                <Text style={styles.progressLabel}>Words Encountered</Text>
              </View>
              <Text style={styles.progressValue}>{wordsSeen}/{totalWords}</Text>
            </View>
            <ProgressBar progress={wordsProgress} height={6} color={C.accent} />

            <View style={[styles.progressRow, { marginTop: 16 }]}>
              <View style={styles.progressLabelRow}>
                <Award size={14} color={C.textSecondary} />
                <Text style={styles.progressLabel}>Words Mastered</Text>
              </View>
              <Text style={styles.progressValue}>{masteredWordsCount}/{totalWords}</Text>
            </View>
            <ProgressBar progress={masteryProgress} height={6} color={C.success} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overall Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.gridCard}>
              <TrendingUp size={18} color={C.primary} />
              <Text style={styles.gridValue}>{stats.totalAnswered}</Text>
              <Text style={styles.gridLabel}>Questions</Text>
            </View>
            <View style={styles.gridCard}>
              <Award size={18} color={C.success} />
              <Text style={styles.gridValue}>{stats.totalCorrect}</Text>
              <Text style={styles.gridLabel}>Correct</Text>
            </View>
            <View style={styles.gridCard}>
              <BookOpen size={18} color={C.accent} />
              <Text style={styles.gridValue}>{completedLessons}</Text>
              <Text style={styles.gridLabel}>Lessons</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={styles.jsonToggle}
            onPress={() => {
              setShowJsonImport(!showJsonImport);
              setJsonInput(customLessonsJson);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            activeOpacity={0.7}
            testID="toggle-json-import"
          >
            <Upload size={18} color={C.accent} />
            <Text style={styles.jsonToggleText}>
              {showJsonImport ? 'Hide JSON Import' : 'Import Custom Questions'}
            </Text>
          </TouchableOpacity>

          {showJsonImport && (
            <View style={styles.jsonSection}>
              <Text style={styles.jsonHint}>
                Paste a JSON array of lesson objects for {langConfig.name}. Each lesson needs: id, level, unit, category, title, titleTarget, description, icon, exercises[], wordIds[]. Optional: ordering (sequential, random, or grouped).
              </Text>
              <Text style={styles.jsonHint}>
                Exercise types: vocabulary, sentence_builder, translation_to_target, translation_to_native, grammar_pattern, error_correction, reading_comprehension, suffix_chain, suffix_attach, question_answer.
              </Text>
              <TextInput
                style={styles.jsonInput}
                value={jsonInput}
                onChangeText={setJsonInput}
                multiline
                placeholder={'[{"id": "custom_01", "level": "A1", ...}]'}
                placeholderTextColor={C.textMuted}
                textAlignVertical="top"
                autoCapitalize="none"
                autoCorrect={false}
                testID="json-input"
              />
              <TouchableOpacity
                style={[
                  styles.jsonSaveButton,
                  jsonStatus === 'success' && styles.jsonSaveSuccess,
                  jsonStatus === 'error' && styles.jsonSaveError,
                ]}
                onPress={handleSaveJson}
                activeOpacity={0.8}
                testID="save-json"
              >
                {jsonStatus === 'success' ? (
                  <CheckCircle2 size={18} color={C.bg} />
                ) : (
                  <Upload size={18} color={C.bg} />
                )}
                <Text style={styles.jsonSaveText}>
                  {jsonStatus === 'success' ? 'Saved!' : jsonStatus === 'error' ? 'Fix JSON' : 'Save & Import'}
                </Text>
              </TouchableOpacity>
              <Text style={styles.jsonTip}>
                Tip: Build your questions in a Google Sheet, export as JSON, and paste here. Custom lessons are saved per language. Use ordering: random for shuffled questions or grouped to batch by type.
              </Text>
            </View>
          )}
        </View>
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
  header: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700' as const,
    color: C.text,
  },
  headerBadges: {
    flexDirection: 'row' as const,
    gap: 8,
  },
  langBadge: {
    backgroundColor: C.accentDim,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(91, 141, 239, 0.2)',
  },
  langBadgeText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: C.accent,
  },
  levelBadge: {
    backgroundColor: C.primaryDim,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(212, 164, 76, 0.3)',
  },
  levelText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: C.primary,
  },
  heroCard: {
    marginHorizontal: 20,
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 24,
  },
  heroRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  heroItem: {
    flex: 1,
    alignItems: 'center' as const,
    gap: 8,
  },
  heroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.primaryDim,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  heroValue: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: C.text,
  },
  heroLabel: {
    fontSize: 12,
    color: C.textSecondary,
  },
  heroDivider: {
    width: 1,
    height: 50,
    backgroundColor: C.border,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: C.text,
    marginBottom: 12,
  },
  radarCard: {
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center' as const,
    borderWidth: 1,
    borderColor: C.border,
  },
  radarLegend: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  radarLegendText: {
    fontSize: 11,
    color: C.textMuted,
    textAlign: 'center' as const,
    lineHeight: 16,
  },
  progressCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  progressRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 10,
  },
  progressLabelRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  },
  progressLabel: {
    fontSize: 14,
    color: C.textSecondary,
  },
  progressValue: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: C.text,
  },
  statsGrid: {
    flexDirection: 'row' as const,
    gap: 10,
  },
  gridCard: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center' as const,
    borderWidth: 1,
    borderColor: C.border,
    gap: 6,
  },
  gridValue: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: C.text,
  },
  gridLabel: {
    fontSize: 12,
    color: C.textSecondary,
  },
  jsonToggle: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  jsonToggleText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: C.accent,
  },
  jsonSection: {
    marginTop: 12,
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  jsonHint: {
    fontSize: 13,
    color: C.textSecondary,
    lineHeight: 19,
    marginBottom: 12,
  },
  jsonInput: {
    backgroundColor: C.surface,
    borderRadius: 10,
    padding: 14,
    fontSize: 13,
    color: C.text,
    minHeight: 160,
    borderWidth: 1,
    borderColor: C.border,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginBottom: 12,
  },
  jsonSaveButton: {
    backgroundColor: C.accent,
    borderRadius: 10,
    paddingVertical: 14,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    marginBottom: 12,
  },
  jsonSaveSuccess: {
    backgroundColor: C.success,
  },
  jsonSaveError: {
    backgroundColor: C.error,
  },
  jsonSaveText: {
    fontSize: 15,
    color: C.bg,
    fontWeight: '700' as const,
  },
  jsonTip: {
    fontSize: 12,
    color: C.textMuted,
    lineHeight: 18,
    fontStyle: 'italic' as const,
  },
});
