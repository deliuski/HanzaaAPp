import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const NOTIFICATIONS = [
  {
    id: "n-1",
    title: "Шинэ багц нээгдлээ",
    description: "N5 Set 4 одоо сурахад бэлэн боллоо.",
    time: "5 минутын өмнө",
  },
  {
    id: "n-2",
    title: "Өдрийн streak хадгалагдлаа",
    description: "Өнөөдрийн давтлагаа амжилттай хийлээ.",
    time: "1 цагийн өмнө",
  },
  {
    id: "n-3",
    title: "Quiz зөвлөгөө",
    description: "Сүүлийн алдаатай үгсээ Flashcard горимоор давтаарай.",
    time: "Өчигдөр",
  },
] as const;

export default function NotificationsScreen() {
  const router = useRouter();
  const { top } = useSafeAreaInsets();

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
        <View className="mb-5 flex-row items-center justify-between">
          <Pressable
            className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card"
            onPress={() => router.back()}
          >
            <MaterialIcons
              name="arrow-back-ios-new"
              size={18}
              color="#9CA3AF"
            />
          </Pressable>

          <Text className="text-sm font-semibold uppercase tracking-[1px] text-foreground">
            Notifications
          </Text>

          <View className="h-10 w-10" />
        </View>

        <View className="overflow-hidden rounded-2xl border border-border bg-card">
          {NOTIFICATIONS.map((item, index) => (
            <View key={item.id}>
              <View className="px-4 py-4">
                <View className="mb-1 flex-row items-center justify-between">
                  <Text className="text-sm font-semibold text-foreground">
                    {item.title}
                  </Text>
                  <Text className="text-[11px] text-muted-foreground">
                    {item.time}
                  </Text>
                </View>
                <Text className="text-xs leading-5 text-muted-foreground">
                  {item.description}
                </Text>
              </View>

              {index < NOTIFICATIONS.length - 1 ? (
                <View className="mx-4 h-px bg-border" />
              ) : null}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
