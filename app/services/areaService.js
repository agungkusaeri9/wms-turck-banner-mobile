import api from "../utils/api";
const getAll = async (limit, page, search) => {
  try {
    const response = await api.get(`api/machine-areas`, {
      params: {
        limit: limit,
        page: page,
        keyword: search,
        paginate: false,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Error fetching products:", error);
    throw error;
  }
};

const areaService = { getAll };
export default areaService;
