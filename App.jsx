import React from "react";
import { Provider } from "react-native-paper";
import { NavigationContainer } from "@react-navigation/native";
import { theme } from "./app/core/theme";
import AppRoutes from "./app/routes/AppRoutes";
import { AuthProvider } from "./app/context/authContext";

export default function App() {
  return (
    <Provider theme={theme}>
      <AuthProvider>
        <NavigationContainer>
          <AppRoutes />
        </NavigationContainer>
      </AuthProvider>
    </Provider>
  );
}
