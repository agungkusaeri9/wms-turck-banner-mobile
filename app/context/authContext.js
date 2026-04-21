import React, { createContext, useState, useEffect } from "react";
import * as SecureStore from "expo-secure-store";
import authService from "../services/authService";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [userToken, setUserToken] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const login = async (username, password, host) => {
    // If username is an object, assume it's the result data
    if (typeof username === "object" && username.token) {
      setUserToken(username.token);
      setUserInfo(username);
      return { success: true };
    }

    const result = await authService.login(username, password, host);
    if (result.success !== false) {
      setUserToken(result.data.token);
      setUserInfo(result.data);
      return { success: true };
    } else {
      return { success: false, message: result.message };
    }
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync("token");
    await SecureStore.deleteItemAsync("user");
    setUserToken(null);
    setUserInfo(null);
  };

  const checkLoginStatus = async () => {
    try {
      const token = await SecureStore.getItemAsync("token");
      const user = await SecureStore.getItemAsync("user");

      if (token && user) {
        setUserToken(token);
        setUserInfo(JSON.parse(user));
      }
    } catch (error) {
      console.log("Error loading token/user:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkLoginStatus();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        userToken,
        userInfo,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
