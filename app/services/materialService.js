import api from "../utils/api";
const getAll = async (limit, page, search) => {
  try {
    const response = await api.get(`api/kanbans`, {
      params: {
        limit: limit,
        page: page,
        keyword: search,
        paginate: true,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Error fetching products:", error);
    throw error;
  }
};

const getCount = async (limit, page, search) => {
  try {
    const response = await api.get(`api/kanbans`, {
      params: {
        limit: limit,
        page: page,
        keyword: search,
        paginate: true,
      },
    });
    return response.data.pagination.total;
  } catch (error) {
    console.error("Error fetching products:", error);
    throw error;
  }
};

export const checkQrCode = async (code, turnOn = true) => {
  try {
    const response = await api.get(`api/kanbans/${code} ${turnOn ? '?turn_on_lamp=true' : ''}`, {});
    return response.data;
  } catch (error) {
    throw error.response?.data;
  }
};

const materialService = { getAll, getCount, checkQrCode };
export default materialService;
