import Ionicons from "@expo/vector-icons/Ionicons";
import { useColorScheme } from "nativewind";
import { Pressable, Text, View } from "react-native";
import { getRuntimeColors } from "../theme/runtimeColors";

const tasks = [
  {
    id: 1,
    icon: "apps" as const,
    title: "1 сет флаш карт давтах",
    progress: "0/20 гүйцэтгэл",
    xp: "+15 XP",
  },
  {
    id: 2,
    icon: "mic" as const,
    title: "Quiz горимд 1 сет дасгал хийх",
    progress: "0/20 гүйцэтгэл",
    xp: "+15 XP",
  },
];

export function DailyTasks() {
  const { colorScheme } = useColorScheme();
  const colors = getRuntimeColors(colorScheme === "dark");

  return (
    <View className="mb-5">
      <View className="flex-row justify-between items-center mb-4 px-1">
        <Text className="text-base font-bold text-foreground">
          Өдрийн даалгавар
        </Text>
        <View className="rounded-full border border-border bg-card px-4 py-1.5 flex-row items-center gap-2">
          <Text className="text-xs font-bold text-primary">өнөөдөр</Text>
          <Ionicons name="chevron-down" size={14} color={colors.iconMuted} />
        </View>
      </View>

      <View className="space-y-4">
        {tasks.map((task) => (
          <Pressable
            key={task.id}
            className="rounded-2xl border border-border bg-card p-5 my-1 flex-row items-center gap-4 active:bg-muted/40"
          >
            <View className="w-12 h-12 rounded-xl bg-muted items-center justify-center">
              <Ionicons name={task.icon} size={24} color={colors.primary} />
            </View>

            <View className="flex-1">
              <Text className="font-bold text-sm text-foreground">
                {task.title}
              </Text>
              <Text className="text-xs text-muted-foreground mt-1 font-medium">
                {task.progress}
              </Text>
            </View>

            <View className="flex-row">
              <Text className="text-xs font-bold text-primary">{task.xp}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
