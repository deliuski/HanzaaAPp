import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ContinueCard } from "../../components/ContinueCard";
import { DailyTasks } from "../../components/DailyTasks";
import { DashboardHeader } from "../../components/DashboardHeader";
import { ProgressCard } from "../../components/ProgressCard";

export default function ListScreen() {
  const { top } = useSafeAreaInsets();
  const headerHeight = top + 72;

  return (
    <View className="flex-1 bg-background">
      <DashboardHeader topInset={top} />
      <ScrollView
        className="flex-1 bg-background"
        contentContainerStyle={{
          paddingTop: headerHeight,
          paddingBottom: 24,
          paddingHorizontal: 14,
        }}
      >
        <View className="pt-4">
          <ProgressCard />
          <ContinueCard />
          <DailyTasks />
        </View>
      </ScrollView>
    </View>
  );
}
