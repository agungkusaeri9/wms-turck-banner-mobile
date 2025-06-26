import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { ToastAndroid } from "react-native";

export const checkQrCode = async (code) => {
  try {
    const base_url = await SecureStore.getItemAsync("base_url");
    const token = await SecureStore.getItemAsync("token");
    console.log({ token });
    // if (!base_url || !token) {
    //   ToastAndroid(
    //     "Base URL or token is missing in AsyncStorage.",
    //     ToastAndroid.SHORT
    //   );
    // }

    const response = await axios.get(
      `${base_url}/api/kanbans/${code}?turn_on_lamp=true`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error("Error checking QR code:", error);
    return error.response?.data;
  }
};

export const stockInCreate = async (code) => {
  try {
    const base_url = await SecureStore.getItemAsync("base_url");
    const token = await SecureStore.getItemAsync("token");
    const response = await axios.post(
      `${base_url}/api/stock-ins`,
      { kanban_code: code },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  } catch (error) {
    return error.response?.data;
  }
};

export const stockOutCreate = async (code, qty) => {
  try {
    const base_url = await SecureStore.getItemAsync("base_url");
    const token = await SecureStore.getItemAsync("token");
    const response = await axios.post(
      `${base_url}/api/stock-out/create`,
      { code, qty },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  } catch (error) {
    return error.response?.data;
  }
};

export const checkHost = async (host) => {
  try {
    const response = await axios.get(`${host}/api/check`);
    return response.data.meta.status;
  } catch (error) {
    return "error";
    console.log("Error fetching host:", error);
  }
};

export const getProducts = async (limit, page, search) => {
  try {
    const base_url = await SecureStore.getItemAsync("base_url");
    const token = await SecureStore.getItemAsync("token");
    const response = await axios.get(`${base_url}/api/kanbans`, {
      params: {
        limit: limit,
        page: page,
        keyword: search,
        paginate: true,
      },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Error fetching products:", error);
    throw error;
  }
};

export const getInfoToday = async () => {
  try {
    const base_url = await SecureStore.getItemAsync("base_url");
    const token = await SecureStore.getItemAsync("token");
    const response = await axios.get(`${base_url}/api/info-today`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching info today:", error);
    throw error;
  }
};
