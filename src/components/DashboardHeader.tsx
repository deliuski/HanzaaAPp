import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useColorScheme } from "nativewind";
import { Image, Pressable, Text, View } from "react-native";
import { getRuntimeColors } from "../theme/runtimeColors";

type DashboardHeaderProps = {
  topInset?: number;
};

export function DashboardHeader({ topInset = 0 }: DashboardHeaderProps) {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const colors = getRuntimeColors(colorScheme === "dark");

  return (
    <View
      className="absolute left-0 right-0 top-0 z-50 border-b border-border bg-background/95"
      style={{ paddingTop: topInset }}
    >
      <View className="flex-row items-center justify-between px-[14px] py-3">
        <View className="flex-row items-center gap-3">
          <Pressable
            className="flex-row items-center gap-2"
            onPress={() => router.push("/settings")}
          >
            <View className="h-10 w-10 overflow-hidden rounded-xl border border-alt_primary bg-card">
              <Image
                source={require("../../assets/images/logo.png")}
                className="h-full w-full"
              />
            </View>
            <Text className="text-[17px] font-bold tracking-[0.5px] text-foreground">
              Hanzaa
            </Text>
          </Pressable>
        </View>

        <View className="flex-row items-center gap-4">
          <View className="flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
            <Text className="text-sm font-bold text-primary">7</Text>
          </View>
          <Pressable onPress={() => router.push("/notifications")}>
            <MaterialCommunityIcons
              name="bell"
              size={24}
              color={colors.iconMuted}
            />
          </Pressable>
          <Pressable onPress={() => router.push("/settings")}>
            <MaterialCommunityIcons
              name="account-circle-outline"
              size={26}
              color={colors.iconMuted}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
