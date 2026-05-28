import React, { useCallback, useEffect, useState } from "react";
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
import { useSignIn, useSSO } from "@clerk/expo";
import * as WebBrowser from "expo-web-browser";
import * as AuthSession from "expo-auth-session";
import { Link, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, AntDesign } from "@expo/vector-icons";
import colors from "@/constants/colors";

WebBrowser.maybeCompleteAuthSession();

const C = colors.light;

export default function SignInScreen() {
  const { signIn, errors, fetchStatus } = useSignIn();
  const { startSSOFlow } = useSSO();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSignIn = async () => {
    const { error } = await signIn.password({ emailAddress: email, password });
    if (error) return;
    if (signIn.status === "complete") {
      await signIn.finalize({
        navigate: ({ decorateUrl }) => {
          const url = decorateUrl("/");
          if (url.startsWith("http")) {
            router.replace("/(home)");
          } else {
            router.replace("/(home)");
          }
        },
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
        {/* Logo */}
        <View style={styles.logoContainer}>
          <Image
            source={require("@/assets/images/icon.png")}
            style={styles.logo}
          />
          <Text style={styles.appName}>quel.ai</Text>
          <Text style={styles.tagline}>Intelligence at your fingertips ✨</Text>
        </View>

        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Sign in to continue</Text>

        {/* Google Button */}
        <Pressable
          style={({ pressed }) => [
            styles.googleBtn,
            pressed && styles.pressed,
          ]}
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

        {/* Email */}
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
        {errors?.fields?.identifier && (
          <Text style={styles.error}>{errors.fields.identifier.message}</Text>
        )}

        {/* Password */}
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

        <Link href="/(auth)/forgot-password" asChild>
          <Pressable style={styles.forgotBtn}>
            <Text style={styles.forgotText}>Forgot password?</Text>
          </Pressable>
        </Link>

        {/* Sign In Button */}
        <Pressable
          style={({ pressed }) => [
            styles.primaryBtn,
            (!email || !password || fetchStatus === "fetching") && styles.btnDisabled,
            pressed && styles.pressed,
          ]}
          onPress={handleSignIn}
          disabled={!email || !password || fetchStatus === "fetching"}
        >
          {fetchStatus === "fetching" ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.primaryBtnText}>Sign In</Text>
          )}
        </Pressable>

        <View style={styles.signupRow}>
          <Text style={styles.signupText}>Don't have an account? </Text>
          <Link href="/(auth)/sign-up" asChild>
            <Pressable>
              <Text style={styles.signupLink}>Sign up</Text>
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
  forgotBtn: { alignSelf: "flex-end", marginBottom: 20 },
  forgotText: { fontFamily: "Inter_500Medium", fontSize: 14, color: C.primary },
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
  signupRow: { flexDirection: "row", justifyContent: "center" },
  signupText: { fontFamily: "Inter_400Regular", fontSize: 14, color: C.mutedForeground },
  signupLink: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: C.primary },
});
