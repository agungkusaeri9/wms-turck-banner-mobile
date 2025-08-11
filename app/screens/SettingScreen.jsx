import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import Button from "../components/Button";
import TextInput from "../components/TextInput";
import { theme } from "../core/theme";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import AuthLayout from "../layouts/AuthLayout";
import { checkHost } from "../services/apiService";
import * as SecureStore from "expo-secure-store";
import { toast } from "@backpackapp-io/react-native-toast";
// import { useNavigation } from "@react-navigation/native";

export default function SettingScreen({ navigation }) {
  const [isLoading, setIsLoading] = useState(false);
  const [host, setHost] = useState({
    value: "http://192.168.245.242:3211",
    error: "",
  });
  const [websocket, setWebsocket] = useState({
    value: "http://192.168.245.242:3001",
    error: "",
  });

  // Alert state & function
  const [alert, setAlert] = useState({
    show: false,
    title: "",
    message: "",
    type: "success",
  });
  const Toasts = (type, title, message) => {
    setAlert({ show: true, title, message, type });
    setTimeout(() => {
      setAlert((a) => ({ ...a, show: false }));
    }, 3000);
  };

  //   const { navigation } = useNavigation();

  const onSubmit = async () => {
    setIsLoading(true);
    // cek host
    // try {
    //   const response = await checkHost(host.value);
    //   if (response !== "success") {
    //     ToastAndroid.show("The host is not valid", ToastAndroid.SHORT);
    //     return;
    //   }
    // } catch (error) {
    //   console.log("Error :", error);
    // } finally {
    //   setIsLoading(false);
    // }

    try {
      setIsLoading(true);
      await checkHost(host.value);
      SecureStore.setItemAsync("base_url", host.value);
      SecureStore.setItemAsync("websocket", websocket.value);
      Toasts("success", "Berhasil", "Telah terhubung ke server");
      navigation.navigate("LoginScreen");
    } catch (error) {
      toast("Gagal terhubung ke server");
      //   Toasts("error", "Gagal", "Gagal terhubung ke server");
      // console.log("Error ", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <View style={{ justifyContent: "center", alignItems: "center", flex: 1 }}>
        <Header>Setting</Header>
        <TextInput
          label="IP"
          returnKeyType="done"
          value={host.value}
          onChangeText={(text) => setHost({ value: text, error: "" })}
          error={!!host.error}
          errorText={host.error}
        />
        <TextInput
          label="IP Websocket"
          returnKeyType="done"
          value={websocket.value}
          onChangeText={(text) => setWebsocket({ value: text, error: "" })}
          error={!!websocket.error}
          errorText={websocket.error}
        />
        <Button mode="contained" onPress={onSubmit} disabled={isLoading}>
          {isLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            "Check"
          )}{" "}
        </Button>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  errorContainer: {
    // marginVertical: 8,
    backgroundColor: theme.colors.error,
    padding: 8,
    borderRadius: 4,
    width: "100%",
  },
  errorText: {
    fontSize: 12,
    color: "white",
    textAlign: "center",
  },
});
