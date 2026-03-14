import { Language } from '@/types';

export interface LanguageConfig {
  id: Language;
  name: string;
  nativeName: string;
  flag: string;
  greeting: string;
  headerTitle: string;
  buildSentenceLabel: string;
  translateToTargetLabel: string;
  translateToNativeLabel: string;
  nativeFlag: string;
}

export const LANGUAGE_CONFIGS: Record<Language, LanguageConfig> = {
  turkish: {
    id: 'turkish',
    name: 'Turkish',
    nativeName: 'Türkçe',
    flag: '🇹🇷',
    greeting: 'Merhaba!',
    headerTitle: 'Learn Turkish',
    buildSentenceLabel: 'Build the Turkish sentence',
    translateToTargetLabel: 'Translate to Turkish',
    translateToNativeLabel: 'Translate to English',
    nativeFlag: '🇬🇧',
  },
  spanish: {
    id: 'spanish',
    name: 'Spanish',
    nativeName: 'Español',
    flag: '🇪🇸',
    greeting: '¡Hola!',
    headerTitle: 'Learn Spanish',
    buildSentenceLabel: 'Build the Spanish sentence',
    translateToTargetLabel: 'Translate to Spanish',
    translateToNativeLabel: 'Translate to English',
    nativeFlag: '🇬🇧',
  },
  french: {
    id: 'french',
    name: 'French',
    nativeName: 'Français',
    flag: '🇫🇷',
    greeting: 'Bonjour!',
    headerTitle: 'Learn French',
    buildSentenceLabel: 'Build the French sentence',
    translateToTargetLabel: 'Translate to French',
    translateToNativeLabel: 'Translate to English',
    nativeFlag: '🇬🇧',
  },
  english: {
    id: 'english',
    name: 'English',
    nativeName: 'English',
    flag: '🇬🇧',
    greeting: 'Hello!',
    headerTitle: 'Learn English',
    buildSentenceLabel: 'Build the correct sentence',
    translateToTargetLabel: 'Write the correct form',
    translateToNativeLabel: 'Simplify the sentence',
    nativeFlag: '🇬🇧',
  },
};

export const AVAILABLE_LANGUAGES: Language[] = ['turkish', 'spanish', 'french', 'english'];

export function getLanguageConfig(language: Language): LanguageConfig {
  return LANGUAGE_CONFIGS[language];
}
