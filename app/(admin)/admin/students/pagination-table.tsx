"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PaginationTableProps {
  currentPage: number;
  limit: number;
  totalItems: number;
}

export function PaginationTable({ currentPage, limit, totalItems }: PaginationTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const totalPages = Math.ceil(totalItems / limit) || 1;
  const start = totalItems === 0 ? 0 : (currentPage - 1) * limit + 1;
  const end = Math.min(currentPage * limit, totalItems);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", newPage.toString());
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleLimitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLimit = e.target.value;
    const params = new URLSearchParams(searchParams.toString());
    params.set("limit", newLimit);
    params.set("page", "1"); // Reset to page 1
    router.push(`${pathname}?${params.toString()}`);
  };

  // Helper to generate page numbers with ellipses
  const getPageNumbers = () => {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  return (
    <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-600 bg-white">
      <div className="flex items-center gap-4">
        <p className="text-[13px]">
          Menampilkan <span className="font-bold text-slate-900">{start} - {end}</span> dari <span className="font-bold text-slate-900">{totalItems}</span> siswa
        </p>
        <div className="hidden sm:flex items-center gap-2 text-[13px]">
          <span className="text-slate-400">Baris per halaman:</span>
          <select 
            className="border border-slate-200 rounded px-2 py-1 bg-slate-50 outline-none cursor-pointer font-medium"
            value={limit}
            onChange={handleLimitChange}
          >
            <option value="5">5</option>
            <option value="10">10</option>
            <option value="25">25</option>
            <option value="50">50</option>
          </select>
        </div>
      </div>
      
      <div className="flex items-center gap-1">
        <Button 
          variant="outline" 
          size="icon" 
          className="w-7 h-7 rounded border-slate-200 text-slate-600 shadow-none disabled:text-slate-300" 
          disabled={currentPage === 1}
          onClick={() => handlePageChange(currentPage - 1)}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        
        {getPageNumbers().map((page, idx) => {
          if (page === '...') {
            return <span key={`ellipsis-${idx}`} className="px-1 text-slate-400 text-xs">...</span>;
          }
          const isCurrent = page === currentPage;
          return (
            <Button 
              key={`page-${page}`}
              variant="outline" 
              size="icon" 
              onClick={() => handlePageChange(page as number)}
              className={`w-7 h-7 rounded shadow-none font-medium ${
                isCurrent 
                ? "border-none bg-[#1e3a8a] text-white" 
                : "border-none hover:bg-slate-100 text-slate-600"
              }`}
            >
              {page}
            </Button>
          );
        })}

        <Button 
          variant="outline" 
          size="icon" 
          className="w-7 h-7 rounded border-slate-200 text-slate-600 hover:bg-slate-50 shadow-none disabled:text-slate-300"
          disabled={currentPage === totalPages || totalPages === 0}
          onClick={() => handlePageChange(currentPage + 1)}
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
