import { useSSO } from "@clerk/expo";
import * as AuthSession from "expo-auth-session";
import { useState } from "react";
import { Alert } from "react-native";

const useSocialAuth = () => {
  const [loadingStrategy, setLoadingStrategy] = useState<string | null>(null);
  const { startSSOFlow } = useSSO();

  const redirectUrl = AuthSession.makeRedirectUri({
    scheme: "hanzaa",
    path: "sso-callback",
  });

  const handleSocialAuth = async (
    strategy: "oauth_google" | "oauth_facebook",
  ) => {
    if (loadingStrategy) return; // guard againts concurrent flows

    setLoadingStrategy(strategy);

    try {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy,
        redirectUrl,
      });

      if (!createdSessionId || !setActive) {
        Alert.alert(
          "Sign-in incomplete",
          "Sign-in did not complete. Please try again.",
        );
        return;
      }

      await setActive({ session: createdSessionId });
    } catch (error: unknown) {
      const message =
        typeof error === "object" &&
        error !== null &&
        "errors" in error &&
        Array.isArray(
          (error as { errors?: Array<{ message?: string }> }).errors,
        )
          ? (error as { errors?: Array<{ message?: string }> }).errors?.[0]
              ?.message || "Failed to sign in. Please try again."
          : "Failed to sign in. Please try again.";

      console.log("Social auth error:", error);
      Alert.alert("Sign-in error", message);
    } finally {
      setLoadingStrategy(null);
    }
  };

  return { handleSocialAuth, loadingStrategy };
};

export default useSocialAuth;
