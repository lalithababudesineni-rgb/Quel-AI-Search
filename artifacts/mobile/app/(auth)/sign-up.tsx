import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useSignUp, useSSO } from "@clerk/expo";
import * as WebBrowser from "expo-web-browser";
import * as AuthSession from "expo-auth-session";
import { Link, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, AntDesign } from "@expo/vector-icons";
import colors from "@/constants/colors";

WebBrowser.maybeCompleteAuthSession();

const C = colors.light;

export default function SignUpScreen() {
  const { signUp, errors, fetchStatus } = useSignUp();
  const { startSSOFlow } = useSSO();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);
  const [codeFocused, setCodeFocused] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const isVerifying =
    signUp.status === "missing_requirements" &&
    signUp.unverifiedFields.includes("email_address") &&
    signUp.missingFields.length === 0;

  const handleSignUp = async () => {
    const { error } = await signUp.password({ emailAddress: email, password });
    if (error) return;
    if (!error) await signUp.verifications.sendEmailCode();
  };

  const handleVerify = async () => {
    await signUp.verifications.verifyEmailCode({ code });
    if (signUp.status === "complete") {
      await signUp.finalize({
        navigate: () => router.replace("/(home)"),
      });
    }
  };

  const handleGoogle = useCallback(async () => {
    setGoogleLoading(true);
    try {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: "oauth_google",
        redirectUrl: AuthSession.makeRedirectUri(),
      });
      if (createdSessionId) {
        await setActive!({
          session: createdSessionId,
          navigate: async () => router.replace("/(home)"),
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGoogleLoading(false);
    }
  }, [startSSOFlow, router]);

  if (isVerifying) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingHorizontal: 28 }]}>
        <View style={styles.logoContainer}>
          <Image source={require("@/assets/images/icon.png")} style={styles.logo} />
          <Text style={styles.appName}>quel.ai</Text>
        </View>
        <Text style={styles.title}>Check your email 📬</Text>
        <Text style={styles.subtitle}>We sent a verification code to {email}</Text>

        <View style={[styles.inputWrap, codeFocused && styles.inputFocused]}>
          <Feather name="shield" size={18} color={codeFocused ? C.primary : C.mutedForeground} style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="6-digit code"
            placeholderTextColor={C.mutedForeground}
            value={code}
            onChangeText={setCode}
            keyboardType="numeric"
            onFocus={() => setCodeFocused(true)}
            onBlur={() => setCodeFocused(false)}
          />
        </View>
        {errors?.fields?.code && (
          <Text style={styles.error}>{errors.fields.code.message}</Text>
        )}

        <Pressable
          style={({ pressed }) => [styles.primaryBtn, !code && styles.btnDisabled, pressed && styles.pressed]}
          onPress={handleVerify}
          disabled={!code || fetchStatus === "fetching"}
        >
          {fetchStatus === "fetching" ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.primaryBtnText}>Verify Email</Text>
          )}
        </Pressable>

        <Pressable
          style={styles.resendBtn}
          onPress={() => signUp.verifications.sendEmailCode()}
        >
          <Text style={styles.resendText}>Resend code</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoContainer}>
          <Image source={require("@/assets/images/icon.png")} style={styles.logo} />
          <Text style={styles.appName}>quel.ai</Text>
          <Text style={styles.tagline}>Your AI research companion 🚀</Text>
        </View>

        <Text style={styles.title}>Create account</Text>
        <Text style={styles.subtitle}>Join quel.ai today</Text>

        <Pressable
          style={({ pressed }) => [styles.googleBtn, pressed && styles.pressed]}
          onPress={handleGoogle}
          disabled={googleLoading}
        >
          {googleLoading ? (
            <ActivityIndicator color={C.foreground} size="small" />
          ) : (
            <>
              <AntDesign name="google" size={20} color={C.foreground} />
              <Text style={styles.googleText}>Continue with Google</Text>
            </>
          )}
        </Pressable>

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.divider} />
        </View>

        <View style={[styles.inputWrap, emailFocused && styles.inputFocused]}>
          <Feather name="mail" size={18} color={emailFocused ? C.primary : C.mutedForeground} style={styles.inputIcon} />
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
        {errors?.fields?.emailAddress && (
          <Text style={styles.error}>{errors.fields.emailAddress.message}</Text>
        )}

        <View style={[styles.inputWrap, passFocused && styles.inputFocused]}>
          <Feather name="lock" size={18} color={passFocused ? C.primary : C.mutedForeground} style={styles.inputIcon} />
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Password"
            placeholderTextColor={C.mutedForeground}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            onFocus={() => setPassFocused(true)}
            onBlur={() => setPassFocused(false)}
          />
          <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
            <Feather name={showPassword ? "eye-off" : "eye"} size={18} color={C.mutedForeground} />
          </Pressable>
        </View>
        {errors?.fields?.password && (
          <Text style={styles.error}>{errors.fields.password.message}</Text>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.primaryBtn,
            (!email || !password || fetchStatus === "fetching") && styles.btnDisabled,
            pressed && styles.pressed,
          ]}
          onPress={handleSignUp}
          disabled={!email || !password || fetchStatus === "fetching"}
        >
          {fetchStatus === "fetching" ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.primaryBtnText}>Create Account</Text>
          )}
        </Pressable>

        <View nativeID="clerk-captcha" />

        <View style={styles.signupRow}>
          <Text style={styles.signupText}>Already have an account? </Text>
          <Link href="/(auth)/sign-in" asChild>
            <Pressable>
              <Text style={styles.signupLink}>Sign in</Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  scroll: { flexGrow: 1, paddingHorizontal: 28, paddingBottom: 40 },
  logoContainer: { alignItems: "center", marginTop: 32, marginBottom: 32 },
  logo: { width: 72, height: 72, borderRadius: 20 },
  appName: { fontFamily: "Inter_700Bold", fontSize: 32, color: C.primary, marginTop: 12, letterSpacing: 1 },
  tagline: { fontFamily: "Inter_400Regular", fontSize: 14, color: C.mutedForeground, marginTop: 6 },
  title: { fontFamily: "Inter_700Bold", fontSize: 26, color: C.foreground, textAlign: "center" },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 15, color: C.mutedForeground, textAlign: "center", marginBottom: 28, marginTop: 4 },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: C.card,
    borderRadius: C.radius,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 15,
    marginBottom: 20,
  },
  googleText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: C.foreground },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 },
  divider: { flex: 1, height: 1, backgroundColor: C.border },
  dividerText: { fontFamily: "Inter_400Regular", fontSize: 13, color: C.mutedForeground },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.input,
    borderRadius: C.radius,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 14,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 16 : 4,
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
  eyeBtn: { padding: 4 },
  error: { fontFamily: "Inter_400Regular", fontSize: 13, color: C.destructive, marginTop: -8, marginBottom: 8 },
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
    marginBottom: 24,
  },
  btnDisabled: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
  primaryBtnText: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#fff" },
  resendBtn: { alignSelf: "center", paddingVertical: 8, marginBottom: 16 },
  resendText: { fontFamily: "Inter_500Medium", fontSize: 14, color: C.primary },
  signupRow: { flexDirection: "row", justifyContent: "center" },
  signupText: { fontFamily: "Inter_400Regular", fontSize: 14, color: C.mutedForeground },
  signupLink: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: C.primary },
});
