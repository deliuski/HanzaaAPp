import { useAuth } from "@clerk/expo";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useColorScheme } from "nativewind";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getRuntimeColors } from "../theme/runtimeColors";
import {
    loadVibrationPreference,
    setVibrationPreference,
} from "../utils/haptics";
import {
    loadThemePreference,
    setThemePreference,
} from "../utils/themePreference";

const SUPPORT_ITEMS = [
  "Бидний тухай",
  "Түгээмэл асуулт",
  "Үйлчилгээний нөхцөл",
  "Нууцлалын бодлого",
  "Холбоо барих",
  "Санал хүсэлт",
] as const;

type SupportItem = (typeof SUPPORT_ITEMS)[number];

const SUPPORT_ITEM_ICONS: Record<
  SupportItem,
  keyof typeof MaterialIcons.glyphMap
> = {
  "Бидний тухай": "info-outline",
  "Түгээмэл асуулт": "quiz",
  "Үйлчилгээний нөхцөл": "description",
  "Нууцлалын бодлого": "shield",
  "Холбоо барих": "mail-outline",
  "Санал хүсэлт": "chat-bubble-outline",
};

export default function SettingsScreen() {
  const { top } = useSafeAreaInsets();
  const router = useRouter();
  const { signOut } = useAuth();
  const { colorScheme, setColorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = getRuntimeColors(isDark);

  const [isVibrationEnabled, setIsVibrationEnabled] = useState(true);
  const [isDarkModeEnabled, setIsDarkModeEnabled] = useState(isDark);

  useEffect(() => {
    let isMounted = true;

    loadVibrationPreference().then((enabled) => {
      if (!isMounted) {
        return;
      }

      setIsVibrationEnabled(enabled);
    });

    loadThemePreference().then((preference) => {
      if (!isMounted) {
        return;
      }

      setColorScheme(preference);
      setIsDarkModeEnabled(preference === "dark");
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleVibrationToggle = (enabled: boolean) => {
    setIsVibrationEnabled(enabled);
    void setVibrationPreference(enabled);
  };

  const handleDarkModeToggle = (enabled: boolean) => {
    setIsDarkModeEnabled(enabled);

    const scheme = enabled ? "dark" : "light";
    setColorScheme(scheme);
    void setThemePreference(scheme);
  };

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: top + 10,
          paddingHorizontal: 14,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-4 flex-row items-center justify-between">
          <Pressable
            className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card"
            onPress={() => router.back()}
          >
            <MaterialIcons
              name="arrow-back-ios-new"
              size={18}
              color={colors.iconMuted}
            />
          </Pressable>

          <Text className="text-sm font-semibold uppercase tracking-[1px] text-foreground">
            Settings
          </Text>

          <View className="h-10 w-10" />
        </View>

        <View className="mb-6">
          <View className="rounded-2xl border border-border bg-card p-4">
            <View className="mb-3 flex-row items-center justify-between">
              <View>
                <Text className="text-xs font-bold uppercase tracking-[1px] text-muted-foreground">
                  Pro Plan
                </Text>
                <Text className="mt-1 text-lg font-bold text-foreground">
                  Гишүүнчлэл
                </Text>
                <Text className="mt-1 text-xs text-muted-foreground">
                  Access exclusive lessons
                </Text>
              </View>

              <Pressable className="h-10 w-10 items-center justify-center rounded-xl bg-alt_primary">
                <MaterialIcons
                  name="workspace-premium"
                  size={20}
                  color={colors.primary}
                />
              </Pressable>
            </View>
          </View>
        </View>

        <View className="mb-6">
          <Text className="mb-3 text-xs font-bold uppercase tracking-[2px] text-muted-foreground">
            Preferences
          </Text>

          <View className="overflow-hidden rounded-2xl border border-border bg-card">
            <View className="flex-row items-center justify-between px-4 py-3">
              <View className="flex-row items-center gap-3">
                <View className="h-8 w-8 items-center justify-center rounded-full bg-muted">
                  <MaterialIcons
                    name="vibration"
                    size={16}
                    color={colors.primary}
                  />
                </View>
                <Text className="text-sm font-semibold text-foreground">
                  Чичиргээ
                </Text>
              </View>

              <Switch
                value={isVibrationEnabled}
                onValueChange={handleVibrationToggle}
                trackColor={{
                  false: colors.trackColorOff,
                  true: colors.trackColorOn,
                }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View className="mx-4 h-px bg-border" />

            <View className="flex-row items-center justify-between px-4 py-3">
              <View className="flex-row items-center gap-3">
                <View className="h-8 w-8 items-center justify-center rounded-full bg-muted">
                  <MaterialIcons
                    name="dark-mode"
                    size={16}
                    color={colors.primary}
                  />
                </View>
                <Text className="text-sm font-semibold text-foreground">
                  Dark горим
                </Text>
              </View>

              <Switch
                value={isDarkModeEnabled}
                onValueChange={handleDarkModeToggle}
                trackColor={{
                  false: colors.trackColorOff,
                  true: colors.trackColorOn,
                }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>
        </View>

        <View className="mb-6">
          <Text className="mb-3 text-xs font-bold uppercase tracking-[2px] text-muted-foreground">
            Support & Info
          </Text>

          <View className="overflow-hidden rounded-2xl border border-border bg-card">
            {SUPPORT_ITEMS.map((item, index) => (
              <View key={item}>
                <Pressable className="flex-row items-center justify-between px-4 py-4">
                  <View className="flex-row items-center gap-3">
                    <View className="h-8 w-8 items-center justify-center rounded-full bg-muted">
                      <MaterialIcons
                        name={SUPPORT_ITEM_ICONS[item]}
                        size={16}
                        color={colors.iconMuted}
                      />
                    </View>
                    <Text className="text-sm font-medium text-foreground">
                      {item}
                    </Text>
                  </View>

                  <MaterialIcons
                    name="chevron-right"
                    size={20}
                    color={colors.iconMuted}
                  />
                </Pressable>

                {index < SUPPORT_ITEMS.length - 1 ? (
                  <View className="mx-4 h-px bg-border" />
                ) : null}
              </View>
            ))}
          </View>
        </View>

        <Pressable
          onPress={handleSignOut}
          className="h-12 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10"
        >
          <Text className="text-sm font-bold text-red-400">Гарах</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
