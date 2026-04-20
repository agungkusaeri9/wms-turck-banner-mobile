import "react-native-gesture-handler";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import React from "react";
import { LogBox } from "react-native";
import { Provider } from "react-native-paper";
import { NavigationContainer } from "@react-navigation/native";
import { theme } from "./app/core/theme";
import AppRoutes from "./app/routes/AppRoutes";
import { AuthProvider } from "./app/context/authContext";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

LogBox.ignoreLogs([
  "[Reanimated] Reduced motion setting is enabled",
  "Reduced motion setting is enabled on this device.",
]);

const queryClient = new QueryClient();

export default function App() {
  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Provider theme={theme}>
          <AuthProvider>
            <QueryClientProvider client={queryClient}>
              <NavigationContainer>
                <AppRoutes />
              </NavigationContainer>
            </QueryClientProvider>
          </AuthProvider>
        </Provider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
