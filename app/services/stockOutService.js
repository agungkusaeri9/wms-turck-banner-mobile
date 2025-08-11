const create = async (code, qty) => {
  try {
    const response = await api.post(`api/stock-out/create`, { code, qty });
    return response.data;
  } catch (error) {
    return error.response?.data;
  }
};

const stockOutService = { create };
export default stockOutService;
