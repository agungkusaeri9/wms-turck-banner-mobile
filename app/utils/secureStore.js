import * as SecureStore from "expo-secure-store";
import { httpToWsUrl } from "../helpers/myHelper";

export const saveApiConfig = async (host, websocketUrl) => {
  await SecureStore.setItemAsync("host", host);
  const websocketUrlConvert = httpToWsUrl(websocketUrl);
  await SecureStore.setItemAsync("websocketUrl", websocketUrlConvert);
};

export const resetApiConfig = async (host, websocketUrl) => {
  await SecureStore.deleteItemAsync("host");
  await SecureStore.deleteItemAsync("websocketUrl");
};

export const getApiConfig = async () => {
  const host = await SecureStore.getItemAsync("host");
  const websocketUrl = await SecureStore.getItemAsync("websocketUrl");
  return { host, websocketUrl };
};

export const saveToken = async (token) => {
  await SecureStore.setItemAsync("token", token);
};

export const getToken = async () => {
  return await SecureStore.getItemAsync("token");
};

export const saveUser = async (user) => {
  // console.log(user);

  await SecureStore.setItemAsync("user", user);
};

export const getUser = async () => {
  const user = await SecureStore.getItemAsync("user");
  return user ? JSON.parse(user) : null;
};
