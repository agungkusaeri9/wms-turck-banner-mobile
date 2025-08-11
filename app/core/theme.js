import { DefaultTheme } from "react-native-paper";

export const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    text: "#2F2F2F",
    primary: "#0B1492FF",
    secondary: "#1F2732",
    error: "#ED1C24",
    navbarPrimary: "#7077DBFF",
    secondaryLight: "#EEEEEE",
    // Gray colors for backgrounds and cards
    gray: {
      light: "#F8F9FA", // Very light gray for main background
      medium: "#E9ECEF", // Medium gray for secondary background
      dark: "#6C757D", // Dark gray for text on light backgrounds
      card: "#FFFFFF", // White for cards
      border: "#DEE2E6", // Light gray for borders
    },
  },
};
