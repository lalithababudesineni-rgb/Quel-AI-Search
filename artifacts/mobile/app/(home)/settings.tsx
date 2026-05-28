import React from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  Image,
} from "react-native";
import { useUser, useClerk } from "@clerk/expo";
import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import colors from "@/constants/colors";

const C = colors.light;

function SettingsRow({
  icon,
  label,
  value,
  onPress,
  danger,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onPress}
    >
      <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
        <Feather name={icon} size={18} color={danger ? C.destructive : C.primary} />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, danger && styles.rowLabelDanger]}>{label}</Text>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      </View>
      {onPress && !danger && (
        <Feather name="chevron-right" size={16} color={C.mutedForeground} />
      )}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const insets = useSafeAreaInsets();

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPad = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  const handleSignOut = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await signOut();
  };

  return (
    <ScrollView
      style={[styles.container, { paddingTop: topPad }]}
      contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 80 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      {/* Avatar */}
      <View style={styles.avatarSection}>
        <View style={styles.avatarWrap}>
          {user?.hasImage ? (
            <Image source={{ uri: user.imageUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarInitial}>
                {user?.firstName?.[0] ?? user?.emailAddresses?.[0]?.emailAddress?.[0]?.toUpperCase() ?? "?"}
              </Text>
            </View>
          )}
          <View style={styles.avatarGlow} />
        </View>
        <Text style={styles.userName}>
          {user?.fullName || user?.firstName || "User"}
        </Text>
        <Text style={styles.userEmail}>
          {user?.emailAddresses?.[0]?.emailAddress ?? ""}
        </Text>
        <View style={styles.badge}>
          <View style={styles.badgeDot} />
          <Text style={styles.badgeText}>quel.ai Pro ✨</Text>
        </View>
      </View>

      {/* Account Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.card}>
          <SettingsRow
            icon="mail"
            label="Email"
            value={user?.emailAddresses?.[0]?.emailAddress ?? ""}
          />
          <View style={styles.divider} />
          <SettingsRow
            icon="user"
            label="Display Name"
            value={user?.fullName || user?.firstName || "Not set"}
          />
          <View style={styles.divider} />
          <SettingsRow
            icon="shield"
            label="Account Security"
            onPress={() => {}}
          />
        </View>
      </View>

      {/* App Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>App</Text>
        <View style={styles.card}>
          <SettingsRow icon="zap" label="AI Model" value="gpt-5.2 (quel.ai)" />
          <View style={styles.divider} />
          <SettingsRow icon="globe" label="Default Language" value="Auto-detect" onPress={() => {}} />
          <View style={styles.divider} />
          <SettingsRow icon="volume-2" label="Voice Output" value="On" onPress={() => {}} />
        </View>
      </View>

      {/* Features */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Features</Text>
        <View style={styles.featuresGrid}>
          {[
            { icon: "message-circle" as const, label: "AI Chat", desc: "Deep research & answers" },
            { icon: "globe" as const, label: "Translation", desc: "Photo text translation" },
            { icon: "mic" as const, label: "Voice Mode", desc: "Speak your questions" },
            { icon: "camera" as const, label: "Image AI", desc: "Analyze any image" },
          ].map((f) => (
            <View key={f.label} style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <Feather name={f.icon} size={20} color={C.primary} />
              </View>
              <Text style={styles.featureLabel}>{f.label}</Text>
              <Text style={styles.featureDesc}>{f.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* About */}
      <View style={styles.section}>
        <View style={styles.card}>
          <SettingsRow icon="info" label="Version" value="1.0.0" />
          <View style={styles.divider} />
          <SettingsRow icon="file-text" label="Privacy Policy" onPress={() => {}} />
          <View style={styles.divider} />
          <SettingsRow icon="help-circle" label="Help & Support" onPress={() => {}} />
        </View>
      </View>

      {/* Sign Out */}
      <Pressable
        style={({ pressed }) => [styles.signOutBtn, pressed && styles.pressed]}
        onPress={handleSignOut}
      >
        <Feather name="log-out" size={18} color={C.destructive} />
        <Text style={styles.signOutText}>Sign Out</Text>
      </Pressable>

      <Text style={styles.footer}>quel.ai — Intelligence at your fingertips ✨</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  content: { paddingHorizontal: 20, gap: 20 },
  header: { paddingTop: 16, marginBottom: 4 },
  title: { fontFamily: "Inter_700Bold", fontSize: 28, color: C.foreground },
  avatarSection: { alignItems: "center", gap: 8, paddingVertical: 16 },
  avatarWrap: { position: "relative", marginBottom: 4 },
  avatar: { width: 88, height: 88, borderRadius: 44, borderWidth: 2, borderColor: C.primary },
  avatarPlaceholder: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: C.card,
    borderWidth: 2,
    borderColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { fontFamily: "Inter_700Bold", fontSize: 32, color: C.primary },
  avatarGlow: {
    position: "absolute",
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: C.glowSoft,
  },
  userName: { fontFamily: "Inter_700Bold", fontSize: 20, color: C.foreground },
  userEmail: { fontFamily: "Inter_400Regular", fontSize: 14, color: C.mutedForeground },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginTop: 4,
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.primary },
  badgeText: { fontFamily: "Inter_500Medium", fontSize: 12, color: C.primary },
  section: { gap: 10 },
  sectionTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: C.mutedForeground, textTransform: "uppercase", letterSpacing: 0.8, paddingHorizontal: 4 },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  rowPressed: { backgroundColor: C.input },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.input,
    alignItems: "center",
    justifyContent: "center",
  },
  rowIconDanger: { backgroundColor: "rgba(239, 68, 68, 0.1)" },
  rowContent: { flex: 1 },
  rowLabel: { fontFamily: "Inter_500Medium", fontSize: 15, color: C.foreground },
  rowLabelDanger: { color: C.destructive },
  rowValue: { fontFamily: "Inter_400Regular", fontSize: 13, color: C.mutedForeground, marginTop: 2 },
  divider: { height: 1, backgroundColor: C.border, marginHorizontal: 16 },
  featuresGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  featureCard: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    gap: 8,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.input,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  featureLabel: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: C.foreground },
  featureDesc: { fontFamily: "Inter_400Regular", fontSize: 12, color: C.mutedForeground },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.destructive,
    paddingVertical: 16,
    marginTop: 4,
  },
  pressed: { opacity: 0.85 },
  signOutText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: C.destructive },
  footer: { fontFamily: "Inter_400Regular", fontSize: 13, color: C.mutedForeground, textAlign: "center", paddingVertical: 8 },
});
