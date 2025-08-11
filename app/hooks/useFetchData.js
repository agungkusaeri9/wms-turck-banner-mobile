import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";

export const useFetchData = () => {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [currentPage, setCurrentPage] = useState(
    usePagination ? Number(searchParams.get("page")) || 1 : 1
  );
  const [limit, setLimit] = useState(
    usePagination ? Number(searchParams.get("limit")) || 10 : 50
  );

  const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
  const debouncedSearch = useDebounce(keyword, 500);
  const [pagination, setPagination] =
    (useState < PaginatedResponse < T > ["pagination"]) | (null > null);

  useEffect(() => {
    if (!usePagination) return;

    const newParams = new URLSearchParams(searchParams.toString());
    newParams.set("limit", limit.toString());
    newParams.set("page", currentPage.toString());
    if (keyword) newParams.set("keyword", keyword);
    router.push(`?${newParams.toString()}`, { scroll: false });
  }, [keyword, currentPage, limit, router, searchParams, usePagination]);

  const fetchData = async () => {
    if (usePagination) {
      const res = await (currentPage, limit, debouncedSearch);
      setPagination(res.pagination);
      return res.data;
    } else {
      const res = await debouncedSearch;
      return res.data;
    }
  };

  const { data, isLoading, refetch } = useQuery({
    queryKey: usePagination
      ? [queryKey, currentPage, limit, debouncedSearch]
      : [queryKey],
    queryFn: fetchData,
  });

  return {
    data,
    isLoading,
    pagination,
    currentPage,
    limit,
    keyword,
    setKeyword,
    setCurrentPage,
    setLimit,
    refetch,
    fetchData,
  };
};
