import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Platform,
  ActivityIndicator,
  Animated,
  Alert,
} from 'react-native';
import { MessageCircle, Volume2, Send, ChevronRight, CheckCircle2, XCircle, ArrowLeft, Lightbulb, Mic, Square, Settings } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { LANGUAGE_CONFIGS } from '@/constants/languages';
import { getConversationsForLanguage } from '@/constants/conversationData';
import { ConversationScenario, Language } from '@/types';
import { generateText } from '@rork-ai/toolkit-sdk';

const STT_URL = 'https://toolkit.rork.com/stt/transcribe/';

const SPEECH_LANG_MAP: Record<Language, string> = {
  turkish: 'tr-TR',
  spanish: 'es-ES',
  french: 'fr-FR',
  english: 'en-US',
};

function fuzzyMatch(input: string, targets: string[]): boolean {
  const clean = (s: string) => s.toLowerCase().trim().replace(/[.,!?;:'"¿¡]/g, '');
  const userClean = clean(input);
  if (!userClean) return false;
  return targets.some((t) => {
    const targetClean = clean(t);
    if (userClean === targetClean) return true;
    if (userClean.includes(targetClean) || targetClean.includes(userClean)) return true;
    const userWords = userClean.split(/\s+/);
    const targetWords = targetClean.split(/\s+/);
    const matchCount = targetWords.filter((w) => userWords.some((uw) => uw === w || (w.length > 3 && uw.startsWith(w.slice(0, -1))))).length;
    if (matchCount >= Math.ceil(targetWords.length * 0.6)) return true;
    const stripped = userWords.filter((w) => !['ben', 'sen', 'o', 'biz', 'siz', 'onlar', 'yo', 'i', 'je', 'tu', 'il', 'elle', 'nous', 'vous', 'ils', 'elles'].includes(w)).join(' ');
    if (stripped === targetClean) return true;
    return false;
  });
}

interface ChatMessage {
  role: 'app' | 'user';
  text: string;
  translation: string;
  correct?: boolean;
  feedback?: string;
  aiFeedback?: string;
}

type InputMode = 'text' | 'voice';

interface VoiceSettings {
  rate: number;
  pitch: number;
}

export default function SpeakingScreen() {
  const { language } = useApp();
  const langConfig = LANGUAGE_CONFIGS[language];

  const conversations = useMemo(
    () => getConversationsForLanguage(language),
    [language]
  );

  const groupedByLevel = useMemo(() => {
    const groups: Record<string, ConversationScenario[]> = {};
    for (const conv of conversations) {
      if (!groups[conv.level]) groups[conv.level] = [];
      groups[conv.level].push(conv);
    }
    return groups;
  }, [conversations]);

  const [activeConversation, setActiveConversation] = useState<ConversationScenario | null>(null);
  const [turnIndex, setTurnIndex] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const webStreamRef = useRef<MediaStream | null>(null);
  const webRecorderRef = useRef<MediaRecorder | null>(null);
  const webChunksRef = useRef<Blob[]>([]);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>({ rate: 0.78, pitch: 1.0 });
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<Speech.Voice[]>([]);
  const [selectedVoiceId, setSelectedVoiceId] = useState<string | null>(null);

  useEffect(() => {
    Speech.getAvailableVoicesAsync().then((voices) => {
      const langCode = SPEECH_LANG_MAP[language];
      const filtered = voices.filter((v) => v.language.startsWith(langCode.split('-')[0]));
      setAvailableVoices(filtered);
      const natural = filtered.find((v) => v.quality === 'Enhanced' || v.name.toLowerCase().includes('premium') || v.name.toLowerCase().includes('enhanced'));
      if (natural) {
        setSelectedVoiceId(natural.identifier);
        console.log('Selected enhanced voice:', natural.name, natural.identifier);
      }
    }).catch((err) => console.log('Could not load voices:', err));
  }, [language]);

  const speakText = useCallback((text: string, lang: Language) => {
    const opts: Speech.SpeechOptions = {
      language: SPEECH_LANG_MAP[lang],
      rate: voiceSettings.rate,
      pitch: voiceSettings.pitch,
    };
    if (selectedVoiceId) {
      opts.voice = selectedVoiceId;
    }
    Speech.speak(text, opts);
  }, [voiceSettings, selectedVoiceId]);

  const startPulse = useCallback(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.2, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    );
    pulse.start();
  }, [pulseAnim]);

  const stopPulse = useCallback(() => {
    pulseAnim.stopAnimation();
    pulseAnim.setValue(1);
  }, [pulseAnim]);

  const startRecordingNative = useCallback(async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        console.log('Audio permission not granted');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync({
        android: {
          extension: '.m4a',
          outputFormat: 2,
          audioEncoder: 3,
          sampleRate: 44100,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        ios: {
          extension: '.wav',
          outputFormat: 1,
          audioQuality: 127,
          sampleRate: 44100,
          numberOfChannels: 1,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: {
          mimeType: 'audio/webm',
          bitsPerSecond: 128000,
        },
      });
      await recording.startAsync();
      recordingRef.current = recording;
      setIsRecording(true);
      startPulse();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      console.log('Recording started (native)');
    } catch (err) {
      console.error('Failed to start recording:', err);
    }
  }, [startPulse]);

  const stopRecordingNative = useCallback(async () => {
    try {
      const recording = recordingRef.current;
      if (!recording) return null;

      await recording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

      const uri = recording.getURI();
      recordingRef.current = null;
      setIsRecording(false);
      stopPulse();
      console.log('Recording stopped, URI:', uri);
      return uri;
    } catch (err) {
      console.error('Failed to stop recording:', err);
      setIsRecording(false);
      stopPulse();
      return null;
    }
  }, [stopPulse]);

  const startRecordingWeb = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        Alert.alert('Not Supported', 'Audio recording is not supported in this browser. Please use HTTPS or try on a mobile device.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      webStreamRef.current = stream;
      webChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) webChunksRef.current.push(e.data);
      };
      recorder.start();
      webRecorderRef.current = recorder;
      setIsRecording(true);
      startPulse();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      console.log('Recording started (web)');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('Failed to start web recording:', errorMessage);

      if (errorMessage.includes('NotAllowedError') || errorMessage.includes('Permission denied')) {
        Alert.alert(
          'Microphone Permission Required',
          'Please allow microphone access in your browser settings. On most browsers, click the lock icon in the address bar and enable the microphone permission, then try again.'
        );
      } else if (errorMessage.includes('NotFoundError')) {
        Alert.alert('No Microphone', 'No microphone was found on this device. Please connect a microphone and try again.');
      } else {
        Alert.alert('Recording Error', 'Could not start recording. Please check your browser permissions and try again.');
      }
    }
  }, [startPulse]);

  const stopRecordingWeb = useCallback(async (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const recorder = webRecorderRef.current;
      if (!recorder) { resolve(null); return; }

      recorder.onstop = () => {
        const blob = new Blob(webChunksRef.current, { type: 'audio/webm' });
        webStreamRef.current?.getTracks().forEach(track => track.stop());
        webStreamRef.current = null;
        webRecorderRef.current = null;
        webChunksRef.current = [];
        setIsRecording(false);
        stopPulse();
        console.log('Recording stopped (web), blob size:', blob.size);
        resolve(blob);
      };
      recorder.stop();
    });
  }, [stopPulse]);

  const transcribeAudio = useCallback(async (uriOrBlob: string | Blob): Promise<string | null> => {
    setIsTranscribing(true);
    try {
      const formData = new FormData();

      if (typeof uriOrBlob === 'string') {
        const uriParts = uriOrBlob.split('.');
        const fileType = uriParts[uriParts.length - 1];
        const audioFile = {
          uri: uriOrBlob,
          name: `recording.${fileType}`,
          type: `audio/${fileType}`,
        } as unknown as Blob;
        formData.append('audio', audioFile);
      } else {
        formData.append('audio', uriOrBlob, 'recording.webm');
      }

      formData.append('language', SPEECH_LANG_MAP[language]);

      const response = await fetch(STT_URL, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        console.error('STT request failed:', response.status);
        setIsTranscribing(false);
        return null;
      }

      const data = await response.json();
      console.log('Transcription result:', data);
      setIsTranscribing(false);
      return data.text || null;
    } catch (err) {
      console.error('Transcription error:', err);
      setIsTranscribing(false);
      return null;
    }
  }, [language]);

  const handleToggleRecording = useCallback(async () => {
    if (isRecording) {
      let transcribedText: string | null = null;
      if (Platform.OS === 'web') {
        const blob = await stopRecordingWeb();
        if (blob) transcribedText = await transcribeAudio(blob);
      } else {
        const uri = await stopRecordingNative();
        if (uri) transcribedText = await transcribeAudio(uri);
      }

      if (transcribedText) {
        setUserInput(transcribedText);
      }
    } else {
      if (Platform.OS === 'web') {
        await startRecordingWeb();
      } else {
        await startRecordingNative();
      }
    }
  }, [isRecording, startRecordingNative, stopRecordingNative, startRecordingWeb, stopRecordingWeb, transcribeAudio]);

  const startConversation = useCallback((scenario: ConversationScenario) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveConversation(scenario);
    setTurnIndex(0);
    setChatHistory([]);
    setUserInput('');
    setShowHint(false);
    setFinished(false);
    setCorrectCount(0);

    const firstTurn = scenario.turns[0];
    if (firstTurn && firstTurn.speaker === 'app') {
      setChatHistory([{ role: 'app', text: firstTurn.text, translation: firstTurn.translation }]);
      speakText(firstTurn.text, scenario.language);
      setTurnIndex(1);
    }
  }, [speakText]);

  const generateFeedback = useCallback((userText: string, expectedResponses: string[], correct: boolean): string => {
    if (correct) return 'Your response makes sense in this context.';

    const cleanUser = userText.toLowerCase().trim();
    if (!cleanUser) return 'Try speaking or typing a response.';

    if (expectedResponses.length > 0) {
      const bestMatch = expectedResponses[0];
      return `Your response didn't quite match. A good response would be: "${bestMatch}"`;
    }
    return 'Try rephrasing your response to better fit the conversation.';
  }, []);

  const evaluateWithAI = useCallback(async (userText: string, context: string, expectedTranslation: string, lang: string): Promise<string> => {
    try {
      setIsEvaluating(true);
      const prompt = `You are a ${lang} language tutor. A student is in a conversation practice.

Context: ${context}
The student was expected to say something like: "${expectedTranslation}"
The student said: "${userText}"

Evaluate their response:
1. Does it make grammatical sense in ${lang}?
2. Is it contextually appropriate for the conversation?
3. Point out any grammar or vocabulary issues briefly.

Keep your response to 2-3 sentences max. Be encouraging but honest.`;

      const result = await generateText(prompt);
      setIsEvaluating(false);
      return result;
    } catch (err) {
      console.error('AI evaluation failed:', err);
      setIsEvaluating(false);
      return '';
    }
  }, []);

  const handleSend = useCallback(async () => {
    if (!activeConversation || !userInput.trim() || finished) return;

    const currentTurn = activeConversation.turns[turnIndex];
    if (!currentTurn || currentTurn.speaker !== 'user') return;

    const acceptable = currentTurn.acceptableResponses || [];
    const correct = acceptable.length > 0 ? fuzzyMatch(userInput, acceptable) : true;
    const feedback = generateFeedback(userInput, acceptable, correct);

    if (correct) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCorrectCount((c) => c + 1);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    const userMessage: ChatMessage = { role: 'user', text: userInput, translation: currentTurn.translation, correct, feedback };
    const newHistory: ChatMessage[] = [...chatHistory, userMessage];
    setChatHistory(newHistory);
    setUserInput('');
    setShowHint(false);

    const langName = LANGUAGE_CONFIGS[language].name;
    evaluateWithAI(userInput, activeConversation.context, currentTurn.translation, langName).then((aiFeedback) => {
      if (aiFeedback) {
        setChatHistory((prev) => prev.map((msg, idx) =>
          idx === prev.length - 1 && msg.role === 'user'
            ? { ...msg, aiFeedback }
            : msg
        ));
      }
    });

    const nextIndex = turnIndex + 1;
    if (nextIndex >= activeConversation.turns.length) {
      setFinished(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    }

    const nextTurn = activeConversation.turns[nextIndex];
    if (nextTurn && nextTurn.speaker === 'app') {
      setTimeout(() => {
        setChatHistory((prev) => [
          ...prev,
          { role: 'app', text: nextTurn.text, translation: nextTurn.translation },
        ]);
        speakText(nextTurn.text, activeConversation.language);

        const afterNext = nextIndex + 1;
        if (afterNext >= activeConversation.turns.length) {
          setFinished(true);
        } else {
          setTurnIndex(afterNext);
        }
      }, 600);
    } else {
      setTurnIndex(nextIndex);
    }

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
  }, [activeConversation, userInput, turnIndex, finished, speakText, chatHistory, generateFeedback, language, evaluateWithAI]);

  const getCurrentHint = useCallback(() => {
    if (!activeConversation) return '';
    const turn = activeConversation.turns[turnIndex];
    return turn?.hint || '';
  }, [activeConversation, turnIndex]);

  const handleBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Speech.stop();
    setActiveConversation(null);
    setFinished(false);
    setIsRecording(false);
    stopPulse();
  }, [stopPulse]);

  if (activeConversation && finished) {
    const totalUserTurns = activeConversation.turns.filter((t) => t.speaker === 'user').length;
    const score = totalUserTurns > 0 ? Math.round((correctCount / totalUserTurns) * 100) : 0;

    return (
      <View style={styles.container}>
        <View style={styles.finishedContainer}>
          <View style={styles.finishedIcon}>
            <MessageCircle size={48} color={C.primary} />
          </View>
          <Text style={styles.finishedTitle}>Conversation Complete!</Text>
          <Text style={styles.finishedSubtitle}>{activeConversation.title}</Text>
          <Text style={styles.finishedScore}>{score}% accuracy</Text>
          <Text style={styles.finishedDetail}>{correctCount} of {totalUserTurns} responses matched</Text>

          <TouchableOpacity style={styles.primaryButton} onPress={handleBack} activeOpacity={0.8}>
            <Text style={styles.primaryButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (activeConversation) {
    const currentTurn = activeConversation.turns[turnIndex];
    const isUserTurn = currentTurn?.speaker === 'user';

    return (
      <View style={styles.container}>
        <View style={styles.chatHeader}>
          <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
            <ArrowLeft size={20} color={C.textSecondary} />
          </TouchableOpacity>
          <View style={styles.chatHeaderInfo}>
            <Text style={styles.chatHeaderTitle}>{activeConversation.title}</Text>
            <Text style={styles.chatHeaderContext}>{activeConversation.context}</Text>
          </View>
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => { setShowVoiceSettings(!showVoiceSettings); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            activeOpacity={0.7}
          >
            <Settings size={16} color={showVoiceSettings ? C.primary : C.textMuted} />
          </TouchableOpacity>
          <View style={styles.modeToggle}>
            <TouchableOpacity
              style={[styles.modeBtn, inputMode === 'text' && styles.modeBtnActive]}
              onPress={() => { setInputMode('text'); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              activeOpacity={0.7}
            >
              <Send size={14} color={inputMode === 'text' ? C.bg : C.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeBtn, inputMode === 'voice' && styles.modeBtnActive]}
              onPress={() => { setInputMode('voice'); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              activeOpacity={0.7}
            >
              <Mic size={14} color={inputMode === 'voice' ? C.bg : C.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {showVoiceSettings && (
          <View style={styles.voiceSettingsPanel}>
            <Text style={styles.voiceSettingsTitle}>Voice Settings</Text>
            <View style={styles.settingRow}>
              <Text style={styles.settingLabel}>Speed: {voiceSettings.rate.toFixed(2)}</Text>
              <View style={styles.settingButtons}>
                <TouchableOpacity style={styles.settingBtn} onPress={() => setVoiceSettings((v) => ({ ...v, rate: Math.max(0.5, v.rate - 0.05) }))}>
                  <Text style={styles.settingBtnText}>-</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.settingBtn} onPress={() => setVoiceSettings((v) => ({ ...v, rate: Math.min(1.2, v.rate + 0.05) }))}>
                  <Text style={styles.settingBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.settingRow}>
              <Text style={styles.settingLabel}>Pitch: {voiceSettings.pitch.toFixed(2)}</Text>
              <View style={styles.settingButtons}>
                <TouchableOpacity style={styles.settingBtn} onPress={() => setVoiceSettings((v) => ({ ...v, pitch: Math.max(0.7, v.pitch - 0.05) }))}>
                  <Text style={styles.settingBtnText}>-</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.settingBtn} onPress={() => setVoiceSettings((v) => ({ ...v, pitch: Math.min(1.5, v.pitch + 0.05) }))}>
                  <Text style={styles.settingBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
            {availableVoices.length > 0 && (
              <View style={styles.voicePickerSection}>
                <Text style={styles.settingLabel}>Voice:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.voiceChipScroll}>
                  {availableVoices.slice(0, 8).map((voice) => (
                    <TouchableOpacity
                      key={voice.identifier}
                      style={[styles.voiceChip, selectedVoiceId === voice.identifier && styles.voiceChipActive]}
                      onPress={() => {
                        setSelectedVoiceId(voice.identifier);
                        Speech.speak(LANGUAGE_CONFIGS[language].greeting, { voice: voice.identifier, rate: voiceSettings.rate, pitch: voiceSettings.pitch });
                      }}
                    >
                      <Text style={[styles.voiceChipText, selectedVoiceId === voice.identifier && styles.voiceChipTextActive]}>
                        {voice.name.replace(/com\.apple\.\w+\.\w+\./, '').substring(0, 16)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        )}

        <ScrollView
          ref={scrollRef}
          style={styles.chatScroll}
          contentContainerStyle={styles.chatContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {chatHistory.map((msg, idx) => (
            <View key={idx}>
              <View
                style={[
                  styles.messageBubble,
                  msg.role === 'user' ? styles.userBubble : styles.appBubble,
                  msg.role === 'user' && msg.correct === true && styles.userBubbleCorrect,
                  msg.role === 'user' && msg.correct === false && styles.userBubbleWrong,
                ]}
              >
                <Text style={styles.messageText}>
                  {msg.text}
                </Text>
                <Text style={styles.messageTranslation}>{msg.translation}</Text>
                {msg.role === 'app' && (
                  <TouchableOpacity
                    style={styles.replayButton}
                    onPress={() => speakText(msg.text, activeConversation.language)}
                    activeOpacity={0.7}
                  >
                    <Volume2 size={14} color={C.accent} />
                  </TouchableOpacity>
                )}
                {msg.role === 'user' && msg.correct !== undefined && (
                  <View style={styles.correctIndicator}>
                    {msg.correct ? (
                      <CheckCircle2 size={14} color={C.success} />
                    ) : (
                      <XCircle size={14} color={C.error} />
                    )}
                  </View>
                )}
              </View>
              {msg.role === 'user' && msg.feedback && (
                <View style={[styles.feedbackBubble, msg.correct ? styles.feedbackCorrect : styles.feedbackWrong]}>
                  <Text style={styles.feedbackText}>{msg.feedback}</Text>
                </View>
              )}
              {msg.role === 'user' && msg.aiFeedback && (
                <View style={styles.aiFeedbackBubble}>
                  <Text style={styles.aiFeedbackLabel}>AI Tutor</Text>
                  <Text style={styles.aiFeedbackText}>{msg.aiFeedback}</Text>
                </View>
              )}
            </View>
          ))}
        </ScrollView>

        {isUserTurn && !finished && (
          <View style={styles.inputArea}>
            {showHint && getCurrentHint() ? (
              <View style={styles.hintBubble}>
                <Lightbulb size={14} color={C.primaryText} />
                <Text style={styles.hintText}>{getCurrentHint()}</Text>
              </View>
            ) : null}

            {inputMode === 'voice' ? (
              <View style={styles.voiceInputArea}>
                <TouchableOpacity
                  style={styles.hintButton}
                  onPress={() => {
                    setShowHint(!showHint);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  activeOpacity={0.7}
                >
                  <Lightbulb size={18} color={showHint ? C.primary : C.textMuted} />
                </TouchableOpacity>

                {isTranscribing ? (
                  <View style={styles.transcribingContainer}>
                    <ActivityIndicator size="small" color={C.primary} />
                    <Text style={styles.transcribingText}>Transcribing...</Text>
                  </View>
                ) : (
                  <Animated.View style={{ transform: [{ scale: isRecording ? pulseAnim : 1 }] }}>
                    <TouchableOpacity
                      style={[styles.micButton, isRecording && styles.micButtonActive]}
                      onPress={handleToggleRecording}
                      activeOpacity={0.7}
                      testID="mic-button"
                    >
                      {isRecording ? (
                        <Square size={24} color={C.white} />
                      ) : (
                        <Mic size={24} color={C.white} />
                      )}
                    </TouchableOpacity>
                  </Animated.View>
                )}

                {userInput.trim() ? (
                  <TouchableOpacity
                    style={styles.sendButton}
                    onPress={handleSend}
                    activeOpacity={0.7}
                    testID="speaking-send-voice"
                  >
                    <Send size={18} color={C.bg} />
                  </TouchableOpacity>
                ) : <View style={{ width: 40 }} />}
              </View>
            ) : (
              <View style={styles.inputRow}>
                <TouchableOpacity
                  style={styles.hintButton}
                  onPress={() => {
                    setShowHint(!showHint);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  activeOpacity={0.7}
                >
                  <Lightbulb size={18} color={showHint ? C.primary : C.textMuted} />
                </TouchableOpacity>
                <TextInput
                  style={styles.chatInput}
                  value={userInput}
                  onChangeText={setUserInput}
                  placeholder="Type your response..."
                  placeholderTextColor={C.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={handleSend}
                  returnKeyType="send"
                  testID="speaking-input"
                />
                <TouchableOpacity
                  style={[styles.sendButton, !userInput.trim() && styles.sendDisabled]}
                  onPress={handleSend}
                  disabled={!userInput.trim()}
                  activeOpacity={0.7}
                  testID="speaking-send"
                >
                  <Send size={18} color={userInput.trim() ? C.bg : C.textMuted} />
                </TouchableOpacity>
              </View>
            )}

            {isEvaluating && (
              <View style={styles.evaluatingRow}>
                <ActivityIndicator size="small" color={C.accent} />
                <Text style={styles.evaluatingText}>AI evaluating your response...</Text>
              </View>
            )}

            {userInput.trim() && inputMode === 'voice' ? (
              <View style={styles.transcriptPreview}>
                <Text style={styles.transcriptText}>{userInput}</Text>
              </View>
            ) : null}

            <Text style={styles.promptText}>{currentTurn.translation}</Text>
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Conversation Practice</Text>
          <Text style={styles.headerSubtitle}>
            {langConfig.flag} {langConfig.name} — Practice real conversations by typing or speaking
          </Text>
        </View>

        <View style={styles.infoCard}>
          <Mic size={24} color={C.accent} />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Voice & Text Input</Text>
            <Text style={styles.infoDesc}>
              The app speaks to you in {langConfig.name}. Respond by typing or tap the mic icon to speak. Your speech is recognized and checked for accuracy.
            </Text>
          </View>
        </View>

        {Object.entries(groupedByLevel).map(([level, scenarios]) => (
          <View key={level} style={styles.levelSection}>
            <Text style={styles.levelTitle}>{level}</Text>
            {scenarios.map((scenario) => (
              <TouchableOpacity
                key={scenario.id}
                style={styles.scenarioCard}
                onPress={() => startConversation(scenario)}
                activeOpacity={0.7}
                testID={`scenario-${scenario.id}`}
              >
                <View style={styles.scenarioInfo}>
                  <Text style={styles.scenarioTitle}>{scenario.title}</Text>
                  <Text style={styles.scenarioDesc}>{scenario.description}</Text>
                  <Text style={styles.scenarioTurns}>
                    {scenario.turns.filter((t) => t.speaker === 'user').length} responses needed
                  </Text>
                </View>
                <ChevronRight size={18} color={C.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        ))}

        {conversations.length === 0 && (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No conversation scenarios available for {langConfig.name} yet.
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
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700' as const,
    color: C.text,
    marginBottom: 6,
  },
  headerSubtitle: {
    fontSize: 15,
    color: C.textSecondary,
    lineHeight: 21,
  },
  infoCard: {
    marginHorizontal: 20,
    backgroundColor: C.accentDim,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row' as const,
    gap: 14,
    borderWidth: 1,
    borderColor: 'rgba(91, 141, 239, 0.2)',
    marginBottom: 24,
    alignItems: 'flex-start' as const,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: C.accent,
    marginBottom: 4,
  },
  infoDesc: {
    fontSize: 13,
    color: C.textSecondary,
    lineHeight: 19,
  },
  levelSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  levelTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: C.primary,
    marginBottom: 10,
  },
  scenarioCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 8,
  },
  scenarioInfo: {
    flex: 1,
  },
  scenarioTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: C.text,
    marginBottom: 3,
  },
  scenarioDesc: {
    fontSize: 13,
    color: C.textSecondary,
    marginBottom: 4,
  },
  scenarioTurns: {
    fontSize: 12,
    color: C.textMuted,
  },
  emptyCard: {
    marginHorizontal: 20,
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
  },
  chatHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  chatHeaderInfo: {
    flex: 1,
  },
  chatHeaderTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: C.text,
  },
  chatHeaderContext: {
    fontSize: 12,
    color: C.textMuted,
    marginTop: 2,
  },
  modeToggle: {
    flexDirection: 'row' as const,
    backgroundColor: C.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden' as const,
  },
  modeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  modeBtnActive: {
    backgroundColor: C.primary,
  },
  chatScroll: {
    flex: 1,
  },
  chatContent: {
    padding: 16,
    paddingBottom: 8,
  },
  messageBubble: {
    maxWidth: '82%',
    borderRadius: 16,
    padding: 14,
    marginBottom: 4,
  },
  appBubble: {
    alignSelf: 'flex-start' as const,
    backgroundColor: C.card,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: C.border,
  },
  userBubble: {
    alignSelf: 'flex-end' as const,
    backgroundColor: '#1A2E1A',
    borderBottomRightRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(61, 214, 140, 0.2)',
  },
  userBubbleCorrect: {
    backgroundColor: 'rgba(61, 214, 140, 0.08)',
    borderColor: 'rgba(61, 214, 140, 0.3)',
  },
  userBubbleWrong: {
    backgroundColor: 'rgba(239, 100, 97, 0.08)',
    borderColor: 'rgba(239, 100, 97, 0.3)',
  },
  messageText: {
    fontSize: 16,
    color: C.text,
    lineHeight: 22,
  },
  messageTranslation: {
    fontSize: 12,
    color: C.textMuted,
    marginTop: 6,
    fontStyle: 'italic' as const,
  },
  replayButton: {
    position: 'absolute' as const,
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: C.accentDim,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  correctIndicator: {
    position: 'absolute' as const,
    top: 8,
    right: 8,
  },
  feedbackBubble: {
    maxWidth: '82%',
    alignSelf: 'flex-end' as const,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  feedbackCorrect: {
    backgroundColor: 'rgba(61, 214, 140, 0.06)',
  },
  feedbackWrong: {
    backgroundColor: 'rgba(239, 100, 97, 0.06)',
  },
  feedbackText: {
    fontSize: 13,
    color: C.textSecondary,
    lineHeight: 18,
    fontStyle: 'italic' as const,
  },
  aiFeedbackBubble: {
    maxWidth: '82%',
    alignSelf: 'flex-end' as const,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    backgroundColor: C.accentDim,
    borderWidth: 1,
    borderColor: 'rgba(91, 141, 239, 0.2)',
  },
  aiFeedbackLabel: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: C.accent,
    marginBottom: 4,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.6,
  },
  aiFeedbackText: {
    fontSize: 13,
    color: C.text,
    lineHeight: 19,
  },
  inputArea: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: C.border,
    backgroundColor: C.surface,
  },
  hintBubble: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: C.primaryDim,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(212, 164, 76, 0.2)',
  },
  hintText: {
    fontSize: 13,
    color: C.primaryText,
    flex: 1,
  },
  inputRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  voiceInputArea: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 16,
  },
  hintButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: C.border,
  },
  micButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.accent,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  micButtonActive: {
    backgroundColor: C.error,
  },
  transcribingContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingVertical: 16,
  },
  transcribingText: {
    fontSize: 14,
    color: C.textSecondary,
  },
  transcriptPreview: {
    marginTop: 8,
    backgroundColor: C.card,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  transcriptText: {
    fontSize: 14,
    color: C.text,
    textAlign: 'center' as const,
  },
  chatInput: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    color: C.text,
    borderWidth: 1,
    borderColor: C.border,
    maxHeight: 80,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.primary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  sendDisabled: {
    backgroundColor: C.card,
  },
  promptText: {
    fontSize: 12,
    color: C.textMuted,
    marginTop: 8,
    textAlign: 'center' as const,
    fontStyle: 'italic' as const,
  },
  evaluatingRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingVertical: 4,
    marginBottom: 4,
  },
  evaluatingText: {
    fontSize: 12,
    color: C.accent,
    fontStyle: 'italic' as const,
  },
  settingsBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: C.border,
  },
  voiceSettingsPanel: {
    backgroundColor: C.surface,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  voiceSettingsTitle: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: C.text,
    marginBottom: 2,
  },
  settingRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  settingLabel: {
    fontSize: 13,
    color: C.textSecondary,
  },
  settingButtons: {
    flexDirection: 'row' as const,
    gap: 8,
  },
  settingBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: C.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: C.border,
  },
  settingBtnText: {
    fontSize: 18,
    color: C.text,
    fontWeight: '600' as const,
  },
  voicePickerSection: {
    gap: 6,
  },
  voiceChipScroll: {
    marginTop: 4,
  },
  voiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    marginRight: 6,
  },
  voiceChipActive: {
    backgroundColor: C.primaryDim,
    borderColor: C.primary,
  },
  voiceChipText: {
    fontSize: 12,
    color: C.textSecondary,
  },
  voiceChipTextActive: {
    color: C.primaryText,
    fontWeight: '600' as const,
  },
  finishedContainer: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 24,
  },
  finishedIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: C.primaryDim,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 20,
  },
  finishedTitle: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: C.text,
    marginBottom: 4,
  },
  finishedSubtitle: {
    fontSize: 16,
    color: C.textSecondary,
    marginBottom: 16,
  },
  finishedScore: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: C.primary,
    marginBottom: 4,
  },
  finishedDetail: {
    fontSize: 14,
    color: C.textSecondary,
    marginBottom: 32,
  },
  primaryButton: {
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 40,
    alignItems: 'center' as const,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: C.bg,
  },
});
