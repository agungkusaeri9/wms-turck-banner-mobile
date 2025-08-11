import axios from "axios";
import api from "../utils/api";
import * as SecureStore from "expo-secure-store";

const getPending = async (limit, page, search) => {
  try {
    const response = await api.get(`api/work-orders`, {
      params: {
        limit: limit,
        page: page,
        keyword: search,
        status: "pending",
      },
    });

    data = response.data;
    return data;
    // return response.data.pagination.total;
  } catch (error) {
    console.error("Error fetching products:", error);
    throw error;
  }
};

const getCount = async (limit = 1, page = 1, search) => {
  try {
    const response = await api.get(`api/work-orders`, {
      params: {
        limit: 1,
        page: page,
        keyword: search,
        status: "pending",
      },
    });
    data = response.data;
    return data.length ?? 0;
  } catch (error) {
    console.error("Error fetching products:", error);
    throw error;
  }
};

const getDetail = async (id) => {
  try {
    const response = await api.get(`api/work-orders/${id}`, {});

    return response.data;
  } catch (error) {
    console.error("Error fetching product:", error);
    throw error;
  }
};

const startShopingList = async (id) => {
  try {
    const token = (await SecureStore.getItemAsync("token")) ?? "";

    const response = await api.post(
      `/api/work-orders/${id}/start`,
      {}, // body kosong
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "Error starting shops list:",
      error.response?.data || error.message
    );
    throw error;
  }
};

const workOrderService = { getPending, getCount, getDetail, startShopingList };
export default workOrderService;
