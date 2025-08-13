import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import * as SecureStore from "expo-secure-store";

export const isLogin = async () => {
  try {
    const base_url = await SecureStore.getItemAsync("base_url");
    const token = await SecureStore.getItemAsync("token");

    if (!base_url || !token) {
      await SecureStore.deleteItemAsync("base_url");
      await SecureStore.deleteItemAsync("token");
      await SecureStore.deleteItemAsync("user");
      return false;
    }

    return true;
  } catch (error) {
    console.log("Error in isLogin:", error);
    return false;
  }

}