import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useColorScheme } from "nativewind";
import { Pressable, Text, View } from "react-native";
import { getRuntimeColors } from "../theme/runtimeColors";

export function ContinueCard() {
  const { colorScheme } = useColorScheme();
  const colors = getRuntimeColors(colorScheme === "dark");

  return (
    <View className="mb-5">
      <Text className="mb-3 px-1 text-base font-bold text-foreground">
        Үргэлжлүүлэх
      </Text>

      <View className="overflow-hidden rounded-2xl border border-border bg-card">
        <Pressable className="flex-row items-center gap-4 rounded-2xl p-5 active:bg-muted/40">
          <View className="h-14 w-14 items-center justify-center rounded-xl bg-alt_primary">
            <MaterialCommunityIcons
              name="crown"
              size={32}
              color={colors.primary}
            />
          </View>

          <View className="flex-1 gap-1">
            <Text className="text-lg font-extrabold text-foreground">
              Гишүүнчлэл авах
            </Text>
            <Text className="text-sm font-medium text-muted-foreground">
              Дүрмээ бүрэн сурч, бүх боломжийг нээгээрэй
            </Text>
          </View>

          <MaterialCommunityIcons
            name="arrow-right"
            size={24}
            color={colors.primary}
          />
        </Pressable>
      </View>
    </View>
  );
}
