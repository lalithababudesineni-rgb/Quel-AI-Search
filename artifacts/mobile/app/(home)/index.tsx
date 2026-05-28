import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  StyleSheet,
  Platform,
  ActivityIndicator,
  Animated,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@clerk/expo";
import * as Speech from "expo-speech";
import * as Haptics from "expo-haptics";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";
import { fetch } from "expo/fetch";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import colors from "@/constants/colors";
import { ChatProvider, useChat, type Message } from "@/context/ChatContext";

const C = colors.light;
const DOMAIN = process.env.EXPO_PUBLIC_DOMAIN;
const BASE_URL = DOMAIN ? `https://${DOMAIN}` : "";

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <View style={[styles.bubble, isUser ? styles.userBubble : styles.assistantBubble]}>
      {!isUser && (
        <View style={styles.aiAvatar}>
          <Text style={styles.aiAvatarText}>Q</Text>
        </View>
      )}
      <View style={[styles.bubbleContent, isUser ? styles.userContent : styles.assistantContent]}>
        <Text style={[styles.bubbleText, isUser ? styles.userText : styles.assistantText]}>
          {message.content}
        </Text>
      </View>
    </View>
  );
}

function TypingIndicator() {
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const anim = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0.3, duration: 400, useNativeDriver: true }),
        ])
      );
    Animated.parallel([anim(dot1, 0), anim(dot2, 200), anim(dot3, 400)]).start();
  }, []);

  return (
    <View style={styles.typingRow}>
      <View style={styles.aiAvatar}>
        <Text style={styles.aiAvatarText}>Q</Text>
      </View>
      <View style={styles.typingBubble}>
        {[dot1, dot2, dot3].map((dot, i) => (
          <Animated.View key={i} style={[styles.dot, { opacity: dot }]} />
        ))}
      </View>
    </View>
  );
}

function ChatScreen() {
  const { messages, isStreaming, sendMessage, clearMessages } = useChat();
  const { getToken } = useAuth();
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState("");
  const [inputFocused, setInputFocused] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const listRef = useRef<FlatList>(null);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    setInput("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await sendMessage(text);
  };

  const handleVoice = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (isRecording && recordingRef.current) {
      setIsRecording(false);
      try {
        await recordingRef.current.stopAndUnloadAsync();
        const uri = recordingRef.current.getURI();
        recordingRef.current = null;

        if (uri) {
          const base64 = await FileSystem.readAsStringAsync(uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          const token = await getToken();
          const res = await fetch(`${BASE_URL}/api/ai/transcribe`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ audioBase64: base64, mimeType: "audio/m4a" }),
          });
          if (res.ok) {
            const data = await res.json() as { text: string };
            if (data.text) {
              setInput(data.text);
            }
          }
        }
      } catch (err) {
        console.error("Recording error:", err);
        setIsRecording(false);
      }
      return;
    }

    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== "granted") return;

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
    } catch (err) {
      console.error("Failed to start recording:", err);
    }
  };

  const handleSpeak = () => {
    const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
    if (!lastAssistant) return;

    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
      return;
    }

    setIsSpeaking(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Speech.speak(lastAssistant.content, {
      language: "en",
      pitch: 1.0,
      rate: 0.95,
      onDone: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
    });
  };

  const lastMsg = messages[messages.length - 1];
  const showTyping = isStreaming && (!lastMsg || lastMsg.role === "user");

  const paddingBottom = insets.bottom + (Platform.OS === "web" ? 34 : 0);
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerDot} />
          <Text style={styles.headerTitle}>quel<Text style={styles.headerDot2}>.ai</Text></Text>
        </View>
        <View style={styles.headerRight}>
          {messages.length > 0 && (
            <Pressable onPress={handleSpeak} style={styles.iconBtn}>
              <Feather name={isSpeaking ? "volume-x" : "volume-2"} size={20} color={isSpeaking ? C.secondary : C.mutedForeground} />
            </Pressable>
          )}
          <Pressable onPress={clearMessages} style={styles.iconBtn}>
            <Feather name="edit-2" size={20} color={C.mutedForeground} />
          </Pressable>
        </View>
      </View>

      {/* Messages */}
      {messages.length === 0 && !isStreaming ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyGlow}>
            <Text style={styles.emptyIcon}>✦</Text>
          </View>
          <Text style={styles.emptyTitle}>Ask me anything</Text>
          <Text style={styles.emptySubtitle}>
            Deep research, analysis, translations, code, creative writing — quel.ai does it all 🌟
          </Text>
          <View style={styles.suggestionsRow}>
            {["Explain quantum computing 🔬", "Write a poem about the sea 🌊", "Research climate change 🌍"].map((s) => (
              <Pressable key={s} style={styles.suggestion} onPress={() => { setInput(s.replace(/ [^\w\s]/g, "").trim()); }}>
                <Text style={styles.suggestionText}>{s}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <MessageBubble message={item} />}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={showTyping ? <TypingIndicator /> : null}
          keyboardShouldPersistTaps="handled"
        />
      )}

      {/* Input */}
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={0}
        style={[styles.inputArea, { paddingBottom: paddingBottom + 8 }]}
      >
        <View style={[styles.inputRow, inputFocused && styles.inputRowFocused]}>
          <TextInput
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder="Ask quel.ai anything..."
            placeholderTextColor={C.mutedForeground}
            multiline
            maxLength={4000}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
          <View style={styles.inputActions}>
            <Pressable
              style={[styles.actionBtn, isRecording && styles.recordingBtn]}
              onPress={handleVoice}
            >
              <Feather name="mic" size={18} color={isRecording ? "#fff" : C.mutedForeground} />
            </Pressable>
            <Pressable
              style={[styles.sendBtn, (!input.trim() || isStreaming) && styles.sendBtnDisabled]}
              onPress={handleSend}
              disabled={!input.trim() || isStreaming}
            >
              {isStreaming ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Feather name="send" size={16} color="#fff" />
              )}
            </Pressable>
          </View>
        </View>
        {isRecording && (
          <View style={styles.recordingIndicator}>
            <View style={styles.recordingDot} />
            <Text style={styles.recordingText}>Recording... tap mic to stop</Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

export default function ChatTab() {
  return (
    <ChatProvider>
      <ChatScreen />
    </ChatProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.primary,
    shadowColor: C.glow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20, color: C.foreground },
  headerDot2: { color: C.primary },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: { padding: 8 },
  list: { padding: 16, gap: 12 },
  bubble: { flexDirection: "row", alignItems: "flex-end", gap: 10, marginBottom: 4 },
  userBubble: { justifyContent: "flex-end" },
  assistantBubble: { justifyContent: "flex-start" },
  aiAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: C.glow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
  },
  aiAvatarText: { fontFamily: "Inter_700Bold", fontSize: 14, color: "#fff" },
  bubbleContent: {
    maxWidth: "80%",
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  userContent: {
    backgroundColor: C.primary,
    borderBottomRightRadius: 4,
    shadowColor: C.glow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  assistantContent: {
    backgroundColor: C.card,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: C.border,
  },
  bubbleText: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22 },
  userText: { color: "#fff" },
  assistantText: { color: C.foreground },
  typingRow: { flexDirection: "row", alignItems: "flex-end", gap: 10, marginBottom: 4 },
  typingBubble: {
    flexDirection: "row",
    gap: 5,
    backgroundColor: C.card,
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.primary,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyGlow: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: C.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: C.glow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    marginBottom: 4,
  },
  emptyIcon: { fontSize: 32, color: C.primary },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 22, color: C.foreground, textAlign: "center" },
  emptySubtitle: { fontFamily: "Inter_400Regular", fontSize: 15, color: C.mutedForeground, textAlign: "center", lineHeight: 22 },
  suggestionsRow: { gap: 10, width: "100%", marginTop: 8 },
  suggestion: {
    backgroundColor: C.card,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  suggestionText: { fontFamily: "Inter_500Medium", fontSize: 14, color: C.foreground },
  inputArea: {
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: C.background,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: C.card,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: C.border,
    paddingLeft: 18,
    paddingRight: 8,
    paddingVertical: 8,
    gap: 8,
  },
  inputRowFocused: {
    borderColor: C.primary,
    shadowColor: C.glow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 10,
  },
  textInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: C.foreground,
    maxHeight: 120,
    paddingVertical: 6,
  },
  inputActions: { flexDirection: "row", alignItems: "center", gap: 6, paddingBottom: 2 },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.input,
    alignItems: "center",
    justifyContent: "center",
  },
  recordingBtn: {
    backgroundColor: C.destructive,
    shadowColor: C.destructive,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: C.glow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
  },
  sendBtnDisabled: { opacity: 0.4 },
  recordingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 8,
    paddingBottom: 4,
    paddingHorizontal: 8,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.destructive,
  },
  recordingText: { fontFamily: "Inter_500Medium", fontSize: 13, color: C.destructive },
});
