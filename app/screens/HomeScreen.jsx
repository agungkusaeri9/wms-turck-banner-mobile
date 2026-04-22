import React, { useEffect, useState } from "react";
import { Text, TouchableOpacity } from "react-native";
import Logo from "../components/Logo";
import Paragraph from "../components/Paragraph";
import { View } from "react-native";
import MainLayout from "../layouts/MainLayout";
import { useFocusEffect } from "@react-navigation/native";
import materialService from "../services/materialService";
import workOrderService from "../services/workOrderService.js";
import { getUser as getStoredUser } from "../utils/authStorage";
import { theme } from "../core/theme.js";

export default function HomeScreen({ navigation }) {
  const [user, setUser] = useState({});
  const [info, setInfo] = useState({
    material: 0,
    work_order_pending: 0,
    work_order_finish: 0,
  });
  const [isLoading, setIsLoading] = useState(false);

  const fetchMaterialTotal = async () => {
    try {
      const materialCount = await materialService.getCount();
      setInfo((prev) => ({
        ...prev,
        material: materialCount,
      }));
    } catch (error) {
      console.error("Gagal fetch material count:", error);
    }
  };
  const fetchWorkOrderPendingTotal = async () => {
    try {
      const workOrderPendingTotal = await workOrderService.getCount();
      setInfo((prev) => ({
        ...prev,
        work_order_pending: workOrderPendingTotal,
      }));
    } catch (error) {
      console.error("Gagal fetch work order pending count:", error);
    }
  };

  useEffect(() => {
    loadUser();
    fetchMaterialTotal();
    fetchWorkOrderPendingTotal();
    // fetchInfoToday();
  }, []);

  const loadUser = async () => {
    const storedUser = await getStoredUser();
    if (storedUser) setUser(storedUser);
  };

  // const handleRefresh = async () => {
  //   setIsLoading(true);
  //   await getUser();
  //   await fetchInfoToday();
  //   setIsLoading(false);
  // };

  useEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: "Dashboard",
      headerStyle: { backgroundColor: theme.colors.navbarPrimary },
      headerTintColor: "#fff",
      headerTitleStyle: { fontWeight: "bold" },
    });
  }, [navigation]);

  return (
    <MainLayout>
      <View
        style={{
          flex: 1,
          // paddingTop: 10,
          justifyContent: "center",
          alignItems: "center",
          alignSelf: "center",
          textAlign: "center",
          padding: "auto",
        }}
      >
        {/* <Logo /> */}
        <Text style={{ fontSize: 18, marginVertical: 10 }}>
          Selamat Datang {user.name}
        </Text>
        <Paragraph>Congratulations you are logged in.</Paragraph>
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          marginHorizontal: 10,
        }}
      >
        <View
          style={{
            backgroundColor: "#C4C8D3FF",
            padding: 10,
            height: 90,
            borderRadius: 10,
            alignItems: "center",
            width: "48%",
            marginBottom: 12,
          }}
        >
          <Text style={{ fontSize: 12 }}>Work Order Pending</Text>
          <Text style={{ fontSize: 35 }}>{info.work_order_pending}</Text>
        </View>
        <View
          style={{
            backgroundColor: "#77B6D3FF",
            padding: 10,
            height: 90,
            borderRadius: 10,
            alignItems: "center",
            width: "48%",
            marginBottom: 12,
          }}
        >
          <Text style={{ fontSize: 12 }}>Material</Text>
          <Text style={{ fontSize: 35 }}>{info.material}</Text>
        </View>
        <View
          style={{
            backgroundColor: "#C48181FF",
            padding: 10,
            height: 90,
            borderRadius: 10,
            alignItems: "center",
            width: "48%",
            marginBottom: 12,
          }}
        >
          <Text style={{ fontSize: 12 }}>Work Order Finish</Text>
          <Text style={{ fontSize: 35 }}>{info.work_order_finish}</Text>
        </View>
      </View>
    </MainLayout>
  );
}
