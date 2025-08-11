import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { ToastAndroid } from "react-native";
import api from "../utils/api";

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), ms)
    ),
  ]);
}

export const getInfoToday = async () => {
  try {
    const response = await api.get(`api/info-today`, {});
    return response.data;
  } catch (error) {
    console.error("Error fetching info today:", error);
    throw error;
  }
};
