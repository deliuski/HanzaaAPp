export type RuntimeColors = {
  primary: string;
  altPrimary: string;
  accent: string;
  iconMuted: string;
  ringStroke: string;
  ringStrokeSoft: string;
  kanji: string;
  trackColorOff: string;
  trackColorOn: string;
};

export function getRuntimeColors(isDark: boolean): RuntimeColors {
  return {
    // Mirrors global.css --primary / --alt-primary tokens.
    primary: "#00D9E0",
    altPrimary: isDark ? "#1C5E61" : "#D2F7F9",
    accent: "#00D9E0",
    iconMuted: isDark ? "#A3ADBD" : "#6A7383",
    // Approximate border token values for react-native-svg / icon props.
    ringStroke: isDark ? "#2E2E2E" : "#E6E6E6",
    ringStrokeSoft: isDark ? "rgba(46,46,46,0.6)" : "rgba(230,230,230,0.6)",
    kanji: isDark ? "#6AA3D7" : "#1A5B91",
    trackColorOff: "#3D4450",
    trackColorOn: "#00D9E0",
  };
}
