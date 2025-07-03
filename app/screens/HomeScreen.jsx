import React, { useEffect, useState } from "react";
import { Text, TouchableOpacity } from "react-native";
import Logo from "../components/Logo";
import Header from "../components/Header";
import Paragraph from "../components/Paragraph";
import { View } from "react-native";
import MainLayout from "../layouts/MainLayout";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { getUserDetail } from "../helpers/getUser";
import { isLogin } from "../middleware/authMiddleware";
import {
  getMaterialCount,
  getWorkOrdersPendingTotal,
} from "../services/apiService";
export default function HomeScreen() {
  const navigation = useNavigation();
  const [user, setUser] = useState([]);
  const [info, setInfo] = useState({
    material: 0,
    work_order_pending: 0,
    work_order_finish: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  // const CekLogin = async () => {
  //   try {
  //     const cek = await isLogin();
  //     if (!cek) {
  //       navigation.navigate("LogoutScreen");
  //     }
  //   } catch (error) {
  //     console.log(error);
  //   }
  // };

  useFocusEffect(
    React.useCallback(() => {
      fetchInfoToday();
      // CekLogin();
    }, [])
  );

  const fetchMaterialTotal = () => {
    const materialCount = getMaterialCount();
    setInfo((prev) => ({
      ...prev,
      material: materialCount,
    }));
  };
  const fetchWorkOrderPendingTotal = () => {
    const workOrderPendingTotal = getWorkOrdersPendingTotal();
    setInfo((prev) => ({
      ...prev,
      work_order_pending: workOrderPendingTotal,
    }));
  };

  useEffect(() => {
    getUser();
    fetchMaterialTotal();
    fetchWorkOrderPendingTotal();
    fetchInfoToday();
  }, []);

  const fetchInfoToday = async () => {
    try {
      // const response = await getInfoToday();
      // if (response.code == 200) {
      //   setInfoToday({
      //     product_total: response.data.total_product,
      //     total_stock_in: response.data.total_stock_in,
      //     total_stock_out: response.data.total_stock_out,
      //   });
      // }
    } catch (error) {
      console.log(error);
    }
  };

  const getUser = async () => {
    const user = await getUserDetail();
    try {
      if (user) {
        setUser(user);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    await getUser();
    await fetchInfoToday();
    setIsLoading(false);
  };

  return (
    <MainLayout>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 10,
          marginTop: 10,
          marginBottom: 10,
        }}
      >
        <Text style={{ fontSize: 22, fontWeight: "bold", color: "#1976d2" }}>
          Home
        </Text>
        <TouchableOpacity onPress={handleRefresh} disabled={isLoading}>
          <Text style={{ fontSize: 22 }}>{isLoading ? "⏳" : "🔄"}</Text>
        </TouchableOpacity>
      </View>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          alignSelf: "center",
          textAlign: "center",
          padding: "auto",
        }}
      >
        <Logo />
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
