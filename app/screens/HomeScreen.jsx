import React, { useEffect, useState } from "react";
import { Text } from "react-native";
import Logo from "../components/Logo";
import Header from "../components/Header";
import Paragraph from "../components/Paragraph";
import { View } from "react-native";
import MainLayout from "../layouts/MainLayout";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { getInfoToday } from "../services/apiService";
import { getUserDetail } from "../helpers/getUser";
import { isLogin } from "../middleware/authMiddleware";
export default function HomeScreen() {
  const navigation = useNavigation();
  const [user, setUser] = useState([]);
  const [infoToday, setInfoToday] = useState({
    product_total: 0,
    total_stock_in: 0,
    total_stock_out: 0,
  });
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

  useEffect(() => {
    getUser();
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
  return (
    <MainLayout>
      <Header>Home</Header>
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

      <View>
        <View
          style={{
            backgroundColor: "#C4C8D3FF",
            padding: 10,
            margin: 10,
            height: 90,
            borderRadius: 10,
            alignItems: "center",
          }}
        >
          <Text style={{ fontSize: 12 }}>Product Total</Text>
          <Text style={{ fontSize: 35 }}>{infoToday.product_total}</Text>
        </View>
        <View
          style={{
            backgroundColor: "#77B6D3FF",
            padding: 10,
            margin: 10,
            height: 90,
            borderRadius: 10,
            alignItems: "center",
          }}
        >
          <Text style={{ fontSize: 12 }}>Stock In Today</Text>
          <Text style={{ fontSize: 35 }}>{infoToday.total_stock_in}</Text>
        </View>
        <View
          style={{
            backgroundColor: "#C48181FF",
            padding: 10,
            margin: 10,
            height: 90,
            borderRadius: 10,
            alignItems: "center",
          }}
        >
          <Text style={{ fontSize: 12 }}>Stock Out Today</Text>
          <Text style={{ fontSize: 35 }}>{infoToday.total_stock_out}</Text>
        </View>
      </View>
    </MainLayout>
  );
}
