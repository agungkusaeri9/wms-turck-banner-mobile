import api from "../utils/api";

const create = async (form) => {
  try {
    const response = await api.post(`api/stock-outs`, form);
    return response.data;
  } catch (error) {
    throw error.response?.data;
  }
};

const stockOutService = { create };
export default stockOutService;
