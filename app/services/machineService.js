import api from "../utils/api";
const getAll = async (limit, page, search) => {
  try {
    const response = await api.get(`api/machines`, {
      params: {
        limit: limit,
        page: page,
        keyword: search,
        paginate: false,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Error fetching machines:", error);
    throw error;
  }
};

const machineService = { getAll };
export default machineService;
