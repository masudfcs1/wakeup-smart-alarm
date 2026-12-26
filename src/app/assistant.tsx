import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LuminousBackground } from '@/components/ui/LuminousBackground';
import { AppHeader, EmeraldButton, GlowCard, PillBadge } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { RADII } from '@/theme/tokens';

const QUICK_PROMPTS = [
  'Wake me up every weekday at 6:30 AM with a math mission',
  'Show my weekly sleep report',
  'When should I go to bed tonight?',
  'Help me beat jet lag',
  'Best morning routine for focus',
];

export default function AssistantScreen() {
  const theme = useAppTheme();
  const chatMessages = useWakeUpStore((s) => s.chatMessages);
  const sendAssistantMessage = useWakeUpStore((s) => s.sendAssistantMessage);
  const confirmAssistantAlarm = useWakeUpStore((s) => s.confirmAssistantAlarm);
  const clearChatHistory = useWakeUpStore((s) => s.clearChatHistory);
  const [text, setText] = useState('');

  const send = (value?: string) => {
    const q = (value ?? text).trim();
    if (!q) return;
    sendAssistantMessage(q);
    if (!value) setText('');
  };

  return (
    <LuminousBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <AppHeader
          title="AI Sleep Assistant"
          onBack={() => router.back()}
          rightIcon="trash-outline"
          onRightPress={clearChatHistory}
        />

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <PillBadge label="On-Device Private Intelligence · Zero Cloud Needed" icon="sparkles" />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 10 }}>
              {QUICK_PROMPTS.map((q) => (
                <Pressable
                  key={q}
                  onPress={() => send(q)}
                  style={[styles.promptChip, { backgroundColor: theme.surface, borderColor: theme.borderSoft }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textSecondary }}>{q}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={{ gap: 12, marginTop: 6 }}>
              {chatMessages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <View
                    key={msg.id}
                    style={[
                      styles.bubbleWrap,
                      { alignSelf: isUser ? 'flex-end' : 'flex-start' },
                    ]}
                  >
                    <View
                      style={[
                        styles.bubble,
                        {
                          backgroundColor: isUser ? theme.primary : theme.surface,
                          borderColor: isUser ? theme.primary : theme.borderSoft,
                        },
                      ]}
                    >
                      <Text style={{ color: isUser ? '#FFFFFF' : theme.text, fontSize: 14, lineHeight: 20 }}>
                        {msg.content}
                      </Text>
                    </View>

                    {msg.suggestedAlarm && (
                      <GlowCard style={{ marginTop: 8, gap: 8 }}>
                        <PillBadge label="Parsed Alarm Draft" icon="alarm-outline" />
                        <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>
                          {msg.suggestedAlarm.summary}
                        </Text>
                        {msg.confirmedAlarmId ? (
                          <PillBadge label="Created & Scheduled!" icon="checkmark-circle" bg={theme.successSoft} color={theme.success} />
                        ) : (
                          <EmeraldButton
                            title="Confirm & Create Alarm"
                            icon="checkmark"
                            onPress={() => void confirmAssistantAlarm(msg.id)}
                          />
                        )}
                      </GlowCard>
                    )}

                    {msg.reportData && (
                      <GlowCard style={{ marginTop: 8, gap: 8 }}>
                        <PillBadge label="Weekly Sleep Report" icon="analytics" />
                        <View style={{ flexDirection: 'row', gap: 10 }}>
                          <View style={[styles.kpi, { backgroundColor: theme.surfaceSoft }]}>
                            <Text style={{ fontSize: 18, fontWeight: '800', color: theme.primaryStrong }}>{msg.reportData.avgHours}h</Text>
                            <Text style={{ fontSize: 11, color: theme.textMuted }}>Avg/night</Text>
                          </View>
                          <View style={[styles.kpi, { backgroundColor: theme.surfaceSoft }]}>
                            <Text style={{ fontSize: 18, fontWeight: '800', color: theme.info }}>{msg.reportData.consistency}%</Text>
                            <Text style={{ fontSize: 11, color: theme.textMuted }}>Consistency</Text>
                          </View>
                          <View style={[styles.kpi, { backgroundColor: theme.surfaceSoft }]}>
                            <Text style={{ fontSize: 18, fontWeight: '800', color: theme.warning }}>{msg.reportData.snoozeRate}%</Text>
                            <Text style={{ fontSize: 11, color: theme.textMuted }}>Snooze rate</Text>
                          </View>
                        </View>
                        <Text style={{ fontSize: 12.5, color: theme.textSecondary, lineHeight: 18 }}>
                          {msg.reportData.topInsight}
                        </Text>
                      </GlowCard>
                    )}
                  </View>
                );
              })}
            </View>
          </ScrollView>

          <View style={[styles.inputBar, { backgroundColor: theme.surface, borderTopColor: theme.borderSoft }]}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder='Try: "Wake me at 7:00 AM weekdays"'
              placeholderTextColor={theme.textMuted}
              onSubmitEditing={() => send()}
              style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceSoft }]}
            />
            <Pressable onPress={() => send()} style={[styles.sendBtn, { backgroundColor: theme.primary }]}>
              <Ionicons name="send" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LuminousBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 24 },
  promptChip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: RADII.pill, borderWidth: 1 },
  bubbleWrap: { maxWidth: '88%' },
  bubble: { paddingHorizontal: 15, paddingVertical: 12, borderRadius: 20, borderWidth: 1 },
  kpi: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1 },
  input: { flex: 1, height: 46, borderRadius: RADII.pill, paddingHorizontal: 16, fontSize: 14 },
  sendBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
