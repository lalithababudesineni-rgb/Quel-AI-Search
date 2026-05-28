import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";

const C = colors.light;

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState("");
  const [emailFocused, setEmailFocused] = useState(false);
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!email) return;
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    setIsLoading(false);
    setSent(true);
  };

  if (sent) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={C.foreground} />
        </Pressable>
        <View style={styles.content}>
          <Text style={styles.iconLg}>📬</Text>
          <Text style={styles.title}>Check your email</Text>
          <Text style={styles.subtitle}>
            If an account exists for{"\n"}
            <Text style={{ color: C.primary }}>{email}</Text>
            {"\n"}you'll receive a password reset link.
          </Text>
          <Pressable
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            onPress={() => router.back()}
          >
            <Text style={styles.primaryBtnText}>Back to Sign In</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Pressable style={styles.backBtn} onPress={() => router.back()}>
        <Feather name="arrow-left" size={22} color={C.foreground} />
      </Pressable>
      <View style={styles.content}>
        <Text style={styles.iconLg}>🔐</Text>
        <Text style={styles.title}>Reset Password</Text>
        <Text style={styles.subtitle}>
          Enter your email and we'll send you a reset link
        </Text>

        <View style={[styles.inputWrap, emailFocused && styles.inputFocused]}>
          <Feather
            name="mail"
            size={18}
            color={emailFocused ? C.primary : C.mutedForeground}
            style={styles.inputIcon}
          />
          <TextInput
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor={C.mutedForeground}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            onFocus={() => setEmailFocused(true)}
            onBlur={() => setEmailFocused(false)}
          />
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.primaryBtn,
            (!email || isLoading) && styles.btnDisabled,
            pressed && styles.pressed,
          ]}
          onPress={handleSend}
          disabled={!email || isLoading}
        >
          <Text style={styles.primaryBtnText}>
            {isLoading ? "Sending..." : "Send Reset Link"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  backBtn: { padding: 20, alignSelf: "flex-start" },
  content: { flex: 1, paddingHorizontal: 28, paddingTop: 20, alignItems: "center" },
  iconLg: { fontSize: 56, marginBottom: 16 },
  title: { fontFamily: "Inter_700Bold", fontSize: 26, color: C.foreground, textAlign: "center", marginBottom: 8 },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 15, color: C.mutedForeground, textAlign: "center", marginBottom: 32, lineHeight: 22 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.input,
    borderRadius: C.radius,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 16 : 4,
    width: "100%",
  },
  inputFocused: {
    borderColor: C.primary,
    shadowColor: C.glow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 15, color: C.foreground },
  primaryBtn: {
    backgroundColor: C.primary,
    borderRadius: C.radius,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: C.glow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 8,
    width: "100%",
  },
  btnDisabled: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
  primaryBtnText: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#fff" },
});
