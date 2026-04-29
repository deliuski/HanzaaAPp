import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";

import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack, useRouter, useSegments } from "expo-router";
import { useColorScheme } from "nativewind";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { KeyboardProvider } from "react-native-keyboard-controller";
import { loadThemePreference } from "../utils/themePreference";

import "../../global.css";

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

if (!publishableKey) {
  throw new Error("Add your Clerk Publishable Key to the .env file");
}

// Rendered inside ClerkProvider so useAuth() works.
// Rendered inside Expo Router's navigation container so useRouter/useSegments work.
function RootLayoutContent() {
  const { isSignedIn, isLoaded } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const { colorScheme, setColorScheme } = useColorScheme();

  useEffect(() => {
    loadThemePreference().then((preference) => {
      setColorScheme(preference);
    });
  }, [setColorScheme]);

  useEffect(() => {
    if (!isLoaded) return;
    const inAuthGroup = segments[0] === "(auth)";
    const inSSOCallback = segments[0] === "sso-callback";
    if (!isSignedIn && !inAuthGroup && !inSSOCallback) {
      router.replace("/(auth)/sign-in");
    } else if (isSignedIn && inAuthGroup) {
      router.replace("/");
    }
  }, [isLoaded, isSignedIn, segments, router]);

  if (!isLoaded) {
    return null;
  }

  const activeTheme = colorScheme === "dark" ? DarkTheme : DefaultTheme;

  return (
    <KeyboardProvider>
      <ThemeProvider value={activeTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen
            name="session/flashcard-session"
            options={{ headerShown: false, animation: "slide_from_right" }}
          />
          <Stack.Screen
            name="session/quiz-session"
            options={{ headerShown: false, animation: "slide_from_right" }}
          />
          <Stack.Screen
            name="session/game-session"
            options={{ headerShown: false, animation: "slide_from_right" }}
          />
        </Stack>
      </ThemeProvider>
    </KeyboardProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
        <RootLayoutContent />
      </ClerkProvider>
    </GestureHandlerRootView>
  );
}
