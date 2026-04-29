import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRef, useState } from "react";
import {
  FlatList,
  Linking,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import useSocialAuth from "../../hooks/useSocialAuth";

const SLIDES = [
  {
    key: "1",
    kanji: "覚", // "Satoru" - To remember/perceive
    reading: "sameru / remember",
    image:
      "https://images.unsplash.com/photo-1507413245164-6160d8298b31?auto=format&fit=crop&w=1400&q=80",
    badge: "SRS Систем",
    icon: "brain" as const, // Тархины дүрс - Ой тогтоолт
    iconColor: "#FF5F6D",
    progress: 0.65,
    title: "Ухаалаг давтлага",
    body: "Таны мартах мөчийг тооцоолж,",
    highlight: " SRS алгоритмаар ",
    tail: "ханзыг тархинд тань урт хугацаанд үлдээхэд тусална.",
  },
  {
    key: "2",
    kanji: "全", // "Zen" - All/Complete
    reading: "zen / complete",
    image:
      "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1400&q=80",
    badge: "N5 - N1 Сан",
    icon: "library" as const, // Номын сан - Их хэмжээний сан
    iconColor: "#2196F3",
    progress: 0.4,
    title: "Үгийн сан",
    body: "Япон хэлний бүх түвшний",
    highlight: " 8440+ ",
    tail: "ханз, нийлэмж үгийг нэг дороос системтэй сураарай.",
  },
  {
    key: "3",
    kanji: "遊", // "Asobu" - To play
    reading: "asobu / play",
    image:
      "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1400&q=80",
    badge: "Интерактив",
    icon: "game-controller" as const, // Тоглоом
    iconColor: "#4CAF50",
    progress: 0.8,
    title: "Тоглоомын аргаар",
    body: "Зөвхөн цээжлэх биш,",
    highlight: " Quiz болон тоглоомоор ",
    tail: "дамжуулан ханзаа уйдахгүйгээр бататгах боломжтой.",
  },
  {
    key: "4",
    kanji: "律", // "Ritsu" - Rhythm/Law/Control
    reading: "ritsu / discipline",
    image:
      "https://images.unsplash.com/photo-1495364141860-b0d036274751?auto=format&fit=crop&w=1400&q=80",
    badge: "Цаг хэмнэлт",
    icon: "notifications-active" as const, // Сануулга
    iconColor: "#9C27B0",
    progress: 1,
    title: "Ухаалаг сануулга",
    body: "Дэмий апп-д цаг үрэх үед",
    highlight: " сурах мэдэгдэл ",
    tail: "ирнэ. Мөн өдөр бүр хичээвэл тусгай хөнгөлөлт аваарай.",
  },
];

export default function SignInScreen() {
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<FlatList>(null);

  const { handleSocialAuth, loadingStrategy } = useSocialAuth();
  const isGoogleClicked = loadingStrategy === "oauth_google";
  const isFacebookClicked = loadingStrategy === "oauth_facebook";
  const isLoading = isGoogleClicked || isFacebookClicked;

  const handleOpenTerms = async () => {
    await Linking.openURL("https://hanzaa.site/terms");
  };

  const handleOpenPrivacy = async () => {
    await Linking.openURL("https://hanzaa.site/privacy");
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
      {/* Swipeable Slides */}
      <View className="flex-1">
        <View className="absolute top-20 self-center h-[380px] w-[380px] rounded-full bg-primary/10" />
        <FlatList
          ref={listRef}
          data={SLIDES}
          keyExtractor={(item) => item.key}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          bounces={false}
          onMomentumScrollEnd={(e) => {
            const index = Math.round(e.nativeEvent.contentOffset.x / width);
            setActiveIndex(index);
          }}
          renderItem={({ item }) => (
            <View
              style={{ width }}
              className="flex-1 items-center justify-center px-8"
            >
              <View className="relative mb-10 h-80 w-80 items-center justify-center">
                <View className="h-72 w-72 overflow-hidden rounded-3xl border border-border/40 bg-card/70">
                  <Image
                    source={{ uri: item.image }}
                    style={{
                      position: "absolute",
                      top: 0,
                      right: 0,
                      bottom: 0,
                      left: 0,
                    }}
                    contentFit="cover"
                  />
                  <View className="absolute inset-0 bg-background/45" />
                  <View className="z-10 h-full items-center justify-center">
                    <Text className="mb-2 text-8xl font-black text-foreground">
                      {item.kanji}
                    </Text>
                    <Text className="text-xs font-bold uppercase tracking-[3px] text-primary">
                      {item.reading}
                    </Text>
                  </View>
                </View>

                <View className="absolute -right-1 -top-1 h-20 w-20 rotate-12 items-center justify-center rounded-2xl border border-border/40 bg-card/80">
                  <Ionicons name={item.icon} size={30} color={item.iconColor} />
                </View>

                <View className="absolute -bottom-3 -left-1 -rotate-3 rounded-full border border-border/40 bg-card/85 px-4 py-2">
                  <Text className="text-xs font-semibold text-muted-foreground">
                    {item.badge}
                  </Text>
                </View>
              </View>

              <View className="max-w-md items-center px-1">
                <Text className="text-center text-4xl font-extrabold leading-tight text-foreground">
                  {item.title}
                </Text>
                <Text className="mt-4 text-center text-base leading-7 text-muted-foreground">
                  {item.body}
                  <Text className="font-semibold text-foreground">
                    {item.highlight}
                  </Text>
                  {item.tail}
                </Text>
              </View>
            </View>
          )}
          className="flex-1"
        />
      </View>

      {/* Dot Indicators */}
      <View className="flex-row items-center justify-center gap-2 pb-2">
        {SLIDES.map((_, i) => (
          <View
            key={i}
            className="h-1.5 rounded-full bg-primary"
            style={{
              width: i === activeIndex ? 24 : 6,
              opacity: i === activeIndex ? 1 : 0.3,
            }}
          />
        ))}
      </View>

      {/* Footer Buttons */}
      <View className="mx-auto w-full max-w-md px-8 pb-6 pt-2">
        <Pressable
          className={`mb-3 h-14 flex-row items-center justify-center gap-3 rounded-full border border-border/50 bg-card active:opacity-90 ${
            isLoading ? "opacity-70" : ""
          }`}
          disabled={isLoading}
          onPress={() => handleSocialAuth("oauth_google")}
        >
          <Image
            source={require("../../../assets/images/google.png")}
            style={{ width: 20, height: 20 }}
          />
          <Text className="text-base font-bold text-card-foreground">
            {isGoogleClicked
              ? "Google-д холбогдож байна..."
              : "Google-р нэвтрэх"}
          </Text>
        </Pressable>

        <Pressable
          className={`h-14 flex-row items-center justify-center gap-3 rounded-full bg-[#1877F2] active:opacity-90 ${
            isLoading ? "opacity-70" : ""
          }`}
          disabled={isLoading}
          onPress={() => handleSocialAuth("oauth_facebook")}
        >
          <FontAwesome name="facebook" size={20} color="#ffffff" />
          <Text className="text-base font-bold text-white">
            {isFacebookClicked
              ? "Facebook-д холбогдож байна..."
              : "Facebook-р нэвтрэх"}
          </Text>
        </Pressable>

        <View className="pt-4">
          <Text className="text-center text-xs leading-5 text-muted-foreground/80">
            Нэвтэрснээр та манай
            <Text
              className="font-bold text-primary underline"
              onPress={handleOpenTerms}
            >
              {" "}
              Үйлчилгээний нөхцөл{" "}
            </Text>
            ба
            <Text
              className="font-bold text-primary underline"
              onPress={handleOpenPrivacy}
            >
              {" "}
              Нууцлалын бодлого
            </Text>
            ыг зөвшөөрч буй хэрэг юм.
          </Text>
        </View>
      </View>

      <View className="mb-2 h-1.5 w-32 self-center rounded-full bg-secondary" />
    </SafeAreaView>
  );
}
