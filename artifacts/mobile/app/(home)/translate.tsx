import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Image,
  ScrollView,
  ActivityIndicator,
  Platform,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import { useAuth } from "@clerk/expo";
import { fetch } from "expo/fetch";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";

const C = colors.light;
const DOMAIN = process.env.EXPO_PUBLIC_DOMAIN;
const BASE_URL = DOMAIN ? `https://${DOMAIN}` : "";

const LANGUAGES = [
  "English", "Spanish", "French", "German", "Italian",
  "Portuguese", "Chinese", "Japanese", "Korean", "Arabic",
  "Hindi", "Russian", "Dutch", "Polish", "Turkish",
];

export default function TranslateScreen() {
  const { getToken } = useAuth();
  const insets = useSafeAreaInsets();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState("image/jpeg");
  const [targetLang, setTargetLang] = useState("English");
  const [result, setResult] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPad = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  const pickImage = async (fromCamera: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setResult(null);
    setError(null);

    const { status } = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== "granted") {
      setError("Permission denied.");
      return;
    }

    const res = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });

    if (!res.canceled && res.assets[0]) {
      setImageUri(res.assets[0].uri);
      setImageMime(res.assets[0].mimeType || "image/jpeg");
    }
  };

  const handleTranslate = async () => {
    if (!imageUri) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const base64 = await FileSystem.readAsStringAsync(imageUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const token = await getToken();
      const response = await fetch(`${BASE_URL}/api/ai/translate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: imageMime,
          targetLanguage: targetLang,
        }),
      });

      if (!response.ok) throw new Error(`Server error: ${response.status}`);
      const data = await response.json() as { result: string };
      setResult(data.result);
    } catch (err: any) {
      setError("Translation failed. Please try again. 😕");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { paddingTop: topPad }]}
      contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 80 }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Photo <Text style={styles.titleAccent}>Translate</Text></Text>
        <Text style={styles.subtitle}>Snap or upload any text to translate 🌍</Text>
      </View>

      {/* Image Picker */}
      {!imageUri ? (
        <View style={styles.pickerArea}>
          <View style={styles.pickerIcon}>
            <Feather name="camera" size={32} color={C.primary} />
          </View>
          <Text style={styles.pickerHint}>Choose an image with text to translate</Text>
          <View style={styles.pickerBtns}>
            <Pressable
              style={({ pressed }) => [styles.pickerBtn, pressed && styles.pressed]}
              onPress={() => pickImage(true)}
            >
              <Feather name="camera" size={18} color={C.primary} />
              <Text style={styles.pickerBtnText}>Camera</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.pickerBtn, pressed && styles.pressed]}
              onPress={() => pickImage(false)}
            >
              <Feather name="image" size={18} color={C.primary} />
              <Text style={styles.pickerBtnText}>Gallery</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.imageContainer}>
          <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
          <Pressable
            style={styles.changeImageBtn}
            onPress={() => { setImageUri(null); setResult(null); }}
          >
            <Feather name="x" size={14} color="#fff" />
            <Text style={styles.changeImageText}>Change</Text>
          </Pressable>
        </View>
      )}

      {/* Language Selector */}
      <View style={styles.langSection}>
        <Text style={styles.langLabel}>Translate to:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.langScroll}>
          {LANGUAGES.map((lang) => (
            <Pressable
              key={lang}
              style={[styles.langChip, targetLang === lang && styles.langChipActive]}
              onPress={() => setTargetLang(lang)}
            >
              <Text style={[styles.langChipText, targetLang === lang && styles.langChipTextActive]}>
                {lang}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Translate Button */}
      <Pressable
        style={({ pressed }) => [
          styles.translateBtn,
          (!imageUri || isLoading) && styles.translateBtnDisabled,
          pressed && styles.pressed,
        ]}
        onPress={handleTranslate}
        disabled={!imageUri || isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <>
            <Feather name="globe" size={18} color="#fff" />
            <Text style={styles.translateBtnText}>Translate</Text>
          </>
        )}
      </Pressable>

      {/* Error */}
      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Result */}
      {result && (
        <View style={styles.resultBox}>
          <View style={styles.resultHeader}>
            <Feather name="check-circle" size={18} color={C.primary} />
            <Text style={styles.resultTitle}>Translation Complete ✨</Text>
          </View>
          <Text style={styles.resultText}>{result}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  content: { paddingHorizontal: 20, gap: 20 },
  header: { paddingTop: 16, marginBottom: 4 },
  title: { fontFamily: "Inter_700Bold", fontSize: 28, color: C.foreground },
  titleAccent: { color: C.primary },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 15, color: C.mutedForeground, marginTop: 4 },
  pickerArea: {
    backgroundColor: C.card,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: C.border,
    borderStyle: "dashed",
    paddingVertical: 48,
    paddingHorizontal: 24,
    alignItems: "center",
    gap: 16,
  },
  pickerIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: C.input,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: C.glow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  pickerHint: { fontFamily: "Inter_400Regular", fontSize: 14, color: C.mutedForeground, textAlign: "center" },
  pickerBtns: { flexDirection: "row", gap: 12 },
  pickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.input,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  pickerBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: C.primary },
  imageContainer: { position: "relative" },
  previewImage: {
    width: "100%",
    height: 220,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  changeImageBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(0,0,0,0.7)",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  changeImageText: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#fff" },
  langSection: { gap: 12 },
  langLabel: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: C.foreground },
  langScroll: { marginHorizontal: -20 },
  langChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    marginRight: 8,
    marginLeft: 2,
  },
  langChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
    shadowColor: C.glow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  langChipText: { fontFamily: "Inter_500Medium", fontSize: 13, color: C.mutedForeground },
  langChipTextActive: { color: "#fff" },
  translateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: C.primary,
    borderRadius: 16,
    paddingVertical: 16,
    shadowColor: C.glow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 8,
  },
  translateBtnDisabled: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
  translateBtnText: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#fff" },
  errorBox: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.destructive,
    padding: 16,
  },
  errorText: { fontFamily: "Inter_500Medium", fontSize: 14, color: C.destructive },
  resultBox: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.primary,
    padding: 20,
    gap: 12,
    shadowColor: C.glow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  resultHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  resultTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: C.primary },
  resultText: { fontFamily: "Inter_400Regular", fontSize: 15, color: C.foreground, lineHeight: 24 },
});
