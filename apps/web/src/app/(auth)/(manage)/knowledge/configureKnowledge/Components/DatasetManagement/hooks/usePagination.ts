// hooks/usePagination.ts
import { useEffect, useMemo, useState } from "react";

interface UsePaginationProps {
  total?: number;
  isLoading: boolean;
}

export const usePagination = ({ total, isLoading }: UsePaginationProps) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [lastTotal, setLastTotal] = useState(0);

  useEffect(() => {
    if (total !== undefined) {
      setLastTotal(total);
    }
  }, [total]);

  const paginationTotal = useMemo(() => {
    if (isLoading) {
      return lastTotal;
    }
    return total || lastTotal;
  }, [isLoading, total, lastTotal]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  return {
    currentPage,
    pageSize,
    paginationTotal,
    handlePageChange,
    handlePageSizeChange,
    setCurrentPage,
  };
};
