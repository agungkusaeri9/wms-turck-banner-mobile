// app/routes/AppRoutes.js
import React, { useContext, useEffect, useState } from "react";
import { createStackNavigator } from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  createDrawerNavigator,
  DrawerContentScrollView,
  DrawerItem,
} from "@react-navigation/drawer";
import { Ionicons } from "@expo/vector-icons";
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity, // <-- penting untuk hamburger
} from "react-native";

import OnboardingScreen from "../screens/OnboardingScreen";
import LoginScreen from "../screens/LoginScreen";
import StockInScreen from "../screens/StockInScreen";
import ShoppingListScreen from "../screens/ShoppingListScreen";
import HomeScreen from "../screens/HomeScreen";
import BalanceScreen from "../screens/BalanceScreen";
import LogoutScreen from "../screens/LogoutScreen";
import SettingScreen from "../screens/SettingScreen";
import StockOutScreen from "../screens/StockOutScreen";

import { theme } from "../core/theme";
import { AuthContext } from "../context/authContext";
import { getToken } from "../utils/secureStore";

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

/* ================= Bottom Tabs ================= */
function MyTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ navigation }) => ({
        tabBarStyle: { height: 60, backgroundColor: "#fff" },
        headerShown: true,
        // Hamburger untuk semua tab:
        headerLeft: () => (
          <TouchableOpacity
            style={{ paddingHorizontal: 12 }}
            onPress={() => navigation.getParent()?.openDrawer()}
          >
            <Ionicons name="menu" size={22} />
          </TouchableOpacity>
        ),
      })}
    >
      <Tab.Screen
        name="Stock In"
        component={StockInScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons name="arrow-down-circle-outline" size={18} color={color} />
          ),
          tabBarLabelStyle: { fontSize: 9 },
          title: "Stock In",
        }}
      />

      <Tab.Screen
        name="Stock Out"
        component={StockOutScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons name="arrow-up-circle-outline" size={18} color={color} />
          ),
          tabBarLabelStyle: { fontSize: 9 },
          title: "Stock Out",
        }}
      />

      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons name="home-outline" size={18} color={color} />
          ),
          tabBarLabelStyle: { fontSize: 9 },
          title: "Home",
        }}
      />

      <Tab.Screen
        name="Shoping List"
        component={ShoppingListScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons name="list-outline" size={18} color={color} />
          ),
          tabBarLabelStyle: { fontSize: 9 },
          title: "Shopping List",
        }}
      />

      <Tab.Screen
        name="Balance"
        component={BalanceScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons name="scale-outline" size={18} color={color} />
          ),
          tabBarLabelStyle: { fontSize: 9 },
          title: "Balance",
        }}
      />
    </Tab.Navigator>
  );
}

/* ============== Custom Drawer Content ============== */
function CustomDrawerContent(props) {
  const { user } = useContext(AuthContext);

  return (
    <DrawerContentScrollView {...props}>
      <View style={styles.profileContainer}>
        <Image
          source={{ uri: user?.avatar || "https://i.pravatar.cc/100" }}
          style={styles.profileImage}
        />
        <Text style={styles.profileName}>{user?.name || "User Name"}</Text>
        <Text style={styles.profileEmail}>{user?.email || "user@email.com"}</Text>
      </View>

      <DrawerItem
        label="Home"
        icon={({ color, size }) => (
          <Ionicons name="home-outline" size={size} color={color} />
        )}
        onPress={() => props.navigation.navigate("MainTabs")}
      />
      <DrawerItem
        label="Settings"
        icon={({ color, size }) => (
          <Ionicons name="settings-outline" size={size} color={color} />
        )}
        onPress={() => props.navigation.navigate("Settings")}
      />
      <DrawerItem
        label="Logout"
        icon={({ color, size }) => (
          <Ionicons name="log-out-outline" size={size} color={color} />
        )}
        onPress={() => props.navigation.navigate("Logout")}
      />
    </DrawerContentScrollView>
  );
}

/* ================= Drawer Navigator ================= */
function MyDrawer() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{ headerShown: false, headerTintColor: 'white' }}
    >
      <Drawer.Screen name="MainTabs" component={MyTabs} />
      <Drawer.Screen name="Settings" component={SettingScreen} />
      <Drawer.Screen name="Logout" component={LogoutScreen} />
    </Drawer.Navigator>
  );
}

/* ================= Root Stack ================= */
export default function AppRoutes() {
  const [config, setConfig] = useState(null);
  const { token, loading } = useContext(AuthContext);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const t = await getToken();
        if (isMounted) {
          setConfig(t);
          console.log({ token: t });
        }
      } catch (err) {
        console.error("Gagal get config", err);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <Stack.Navigator initialRouteName={token ? "Main" : "Main"}>
      <Stack.Screen
        name="OnboardingScreen"
        component={OnboardingScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="LoginScreen"
        component={LoginScreen}
        options={{
          headerShown: true,
          title: "Login",
          headerStyle: { backgroundColor: theme.colors.navbarPrimary },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "bold" },
        }}
      />
      <Stack.Screen name="Main" component={MyDrawer} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}

/* ================= Styles ================= */
const styles = StyleSheet.create({
  profileContainer: {
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    marginBottom: 10,
  },
  profileImage: { width: 80, height: 80, borderRadius: 40, marginBottom: 10 },
  profileName: { fontSize: 16, fontWeight: "bold" },
  profileEmail: { fontSize: 12, color: "#888" },
});
