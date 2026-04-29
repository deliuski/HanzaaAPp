import { Icon, Label, NativeTabs } from "expo-router/unstable-native-tabs";
import { useColorScheme } from "nativewind";
import { getRuntimeColors } from "../../theme/runtimeColors";

export default function TabsLayout() {
  const { colorScheme } = useColorScheme();
  const colors = getRuntimeColors(colorScheme === "dark");

  const tabTintColor = colors.primary;

  return (
    <NativeTabs tintColor={tabTintColor}>
      <NativeTabs.Trigger name="index">
        <Label>Нүүр</Label>
        <Icon sf={{ default: "house", selected: "house.fill" }} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="learn">
        <Icon sf={{ default: "square.stack", selected: "square.stack.fill" }} />
        <Label>Сурах</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="dictionary">
        <Icon
          sf={{
            default: "character.book.closed",
            selected: "character.book.closed.fill",
          }}
        />
        <Label>Толь бичиг</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
