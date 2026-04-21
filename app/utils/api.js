import axios from "axios";
import * as SecureStore from "expo-secure-store";

const api = axios.create({
  timeout: 5000,
});

// Request Interceptor
api.interceptors.request.use(
  async (config) => {
    // Set baseURL dynamically from SecureStore
    const host = await SecureStore.getItemAsync("host");
    if (host) {
      config.baseURL = host;
    }

    const token = await SecureStore.getItemAsync("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response) {
      const { status } = error.response;

      if (status === 401) {
        console.warn("Unauthorized. Redirect to login?");
      } else if (status >= 500) {
        console.error("Server error");
      }
    } else {
      console.log("Network Error or Server Unreachable");
    }

    return Promise.reject(error);
  }
);

export default api;
