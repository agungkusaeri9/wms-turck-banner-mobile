import api from "../utils/api";

const create = async (code) => {
  try {
    const response = await api.post(`api/stock-ins`, { kanban_code: code });
    return response.data;
  } catch (error) {
    throw error.response?.data;
    // return error.response?.data;
  }
};

const stockInService = { create };
export default stockInService;
