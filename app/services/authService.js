// services/authService.js
import axios from "axios";
import api from "../utils/api";
import { saveApiConfig, saveToken, saveUser } from "../utils/secureStore";
const login = async (username, password, host) => {
  try {
    const response = await api.post("/api/auth/login", {
      username,
      password,
    });

    console.log({ response });
    await saveToken(response.data.data.token);
    await saveUser(JSON.stringify(response.data.data));
    return response.data;
  } catch (error) {
    return {
      success: false,
      code: error.response?.status || 500,
      message: error.response?.data?.message || "Login failed.",
    };
  }
};

const pingServer = async (host, websocketUrl) => {
  console.log({ host });
  try {
    const response = await axios.post(`${host}`, {
      username: null,
      password: null,
    });

    return { success: true, data: response.data };
  } catch (error) {
    if (error.response.data.status == 401) {
      await saveApiConfig(host, websocketUrl);

      // console.log("Error", error.response.data.status);
      return {
        success: true,
        code: 200,
        message: "Connected",
      };
    } else if (error.request) {
      return {
        success: false,
        code: 400,
        message: "Cannot connect to server.",
      };
    } else {
      return {
        success: false,
        code: 500,
        message: "Unknown error.",
      };
    }
  }
};

export default { login, pingServer };
