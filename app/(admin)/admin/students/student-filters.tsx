"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, Download } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

export function StudentFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Directly read from searchParams for the UI to be 100% in sync with the URL
  const searchVal = searchParams.get("search") || "";
  const statusVal = searchParams.get("status") || "Semua";
  const kelasVal = searchParams.get("kelas") || "Semua Kelas";
  const jurusanVal = searchParams.get("jurusan") || "Semua Jurusan";

  const [search, setSearch] = useState(searchVal);

  // Sync internal state if URL changes externally
  useEffect(() => {
    setSearch(searchParams.get("search") || "");
  }, [searchParams]);

  // Debounced search
  useEffect(() => {
    const delay = setTimeout(() => {
      // Prevent pushing if it's the same as current URL to avoid infinite loops
      if ((searchParams.get("search") || "") === search) return;
      
      const params = new URLSearchParams(searchParams.toString());
      if (search) params.set("search", search);
      else params.delete("search");
      
      params.set("page", "1"); // Reset pagination
      router.push(`${pathname}?${params.toString()}`);
    }, 400);

    return () => clearTimeout(delay);
  }, [search, pathname, router, searchParams]);

  const handleFilterChange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "Semua" && !value.includes("Semua ")) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set("page", "1"); // Reset pagination
    router.push(`${pathname}?${params.toString()}`);
  };

  const exportExcel = () => {
    window.location.href = `/api/export-students?${searchParams.toString()}`;
  };

  return (
    <div className="p-4 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between bg-white">
      <div className="relative w-full md:w-[350px]">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input 
          placeholder="Cari siswa berdasarkan nama atau NIS..." 
          className="pl-9 bg-slate-50/50 border-slate-200 h-10 text-sm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="flex items-center gap-3 w-full md:w-auto">
        <select 
          className="h-10 px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-md text-sm text-slate-600 outline-none w-full md:w-auto cursor-pointer font-medium"
          value={statusVal}
          onChange={(e) => handleFilterChange("status", e.target.value)}
        >
          <option value="Semua">Filter Status: Semua</option>
          <option value="Aktif">Aktif</option>
          <option value="Non-Aktif">Non-Aktif</option>
        </select>
        
        <select 
          className="h-10 px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-md text-sm text-slate-600 outline-none w-full md:w-auto cursor-pointer font-medium"
          value={kelasVal}
          onChange={(e) => handleFilterChange("kelas", e.target.value)}
        >
          <option value="Semua Kelas">Semua Kelas</option>
          <option value="X">Kelas X</option>
          <option value="XI">Kelas XI</option>
          <option value="XII">Kelas XII</option>
        </select>

        <select 
          className="h-10 px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-md text-sm text-slate-600 outline-none w-full md:w-auto cursor-pointer font-medium"
          value={jurusanVal}
          onChange={(e) => handleFilterChange("jurusan", e.target.value)}
        >
          <option value="Semua Jurusan">Semua Jurusan</option>
          <option value="IPA">IPA</option>
          <option value="IPS">IPS</option>
          <option value="Umum">Umum</option>
        </select>

        <Button 
          variant="outline" 
          onClick={exportExcel}
          className="h-10 bg-slate-50/50 border-slate-200 text-slate-700 w-full md:w-auto font-medium shadow-none"
        >
          <Download className="w-4 h-4 mr-2" /> Ekspor
        </Button>
      </div>
    </div>
  );
}
