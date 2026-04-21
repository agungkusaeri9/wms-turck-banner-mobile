// app/routes/AppRoutes.js
import React, { useCallback, useContext, useEffect, useState } from "react";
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
import ConfigScreen from "../screens/ConfigScreen";

import { theme } from "../core/theme";
import { AuthContext } from "../context/authContext";
import { getToken, getUser } from "../utils/secureStore";
import { useFocusEffect } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

/* ================= Bottom Tabs ================= */
function MyTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ navigation }) => ({
        tabBarStyle: {
          height: 60,
          backgroundColor: "white",
          // borderTopWidth: 1,
          // position: "absolute",
          elevation: 0,
          // width: '90%',
          // left: '5%',
          // bottom: 10,
          // borderRadius: 16,
        },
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


function CustomDrawerContent(props) {
  const [user, setUser] = useState({});

  const getProfile = async () => {
    const userProfile = await getUser();
    console.log(userProfile)
    setUser(userProfile);
  }
  useEffect(() => {
    getProfile();
  }, []);

  return (
    <DrawerContentScrollView {...props}>
      <View style={styles.profileContainer}>
        <Image
          source={require("../../assets/images/avatar.png")}
          style={styles.profileImage}
        />
        <Text style={styles.profileName}>{user?.name || "-"}</Text>
        <Text style={styles.profileEmail}>{user?.role || "-"}</Text>
      </View>

      <DrawerItem
        label="Dashboard"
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
        label="Config"
        icon={({ color, size }) => (
          <Ionicons name="construct-outline" size={size} color={color} />
        )}
        onPress={() => props.navigation.navigate("Config")}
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


function MyDrawer() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{ headerShown: false, headerTintColor: 'white' }}
    >
      <Drawer.Screen name="MainTabs" component={MyTabs} />
      <Drawer.Screen name="Settings" component={SettingScreen} />
      <Drawer.Screen name="Config" component={ConfigScreen} />
      <Drawer.Screen name="Logout" component={LogoutScreen} />
    </Drawer.Navigator>
  );
}

/* ================= Root Stack ================= */
export default function AppRoutes() {
  const [isToken, setIsToken] = useState(null);
  // const { token, loading } = useContext(AuthContext);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      (async () => {
        try {
          const t = await getToken();
          if (isMounted) {
            setIsToken(t);
          }
        } catch (err) {
          console.error("Gagal get config", err);
        }
      })();
      return () => {
        isMounted = false;
      };
    }, [])
  );


  return (
    <>
      {/* <StatusBar style="light" translucent backgroundColor="transparent" /> */}
      <Stack.Navigator initialRouteName={isToken ? "Main" : "OnboardingScreen"}>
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
    </>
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
  profileImage: { width: 60, height: 60, borderRadius: 40, marginBottom: 10 },
  profileName: { fontSize: 16, fontWeight: "bold" },
  profileEmail: { fontSize: 12, color: "#888" },
});
