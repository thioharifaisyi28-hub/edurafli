"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, Download, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { CLASS_LIST } from "@/lib/constants";

interface TeacherFiltersProps {
  onSearchChange?: (val: string) => void;
  selectedCategory?: string;
  onCategoryChange?: (cat: string) => void;
}

const CATEGORIES = [
  "Semua",
  "Mata Pelajaran Aktif",
  "IPA",
  "IPS",
  "Produktif/Web",
];

export function TeacherFilters({
  onSearchChange,
  selectedCategory = "Semua",
  onCategoryChange,
}: TeacherFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const searchVal = searchParams.get("search") || "";
  const statusVal = searchParams.get("status") || "Semua";
  const kelasVal = searchParams.get("kelas") || "Semua Kelas";

  const [search, setSearch] = useState(searchVal);

  useEffect(() => {
    setSearch(searchParams.get("search") || "");
  }, [searchParams]);

  useEffect(() => {
    const delay = setTimeout(() => {
      if ((searchParams.get("search") || "") === search) return;

      const params = new URLSearchParams(searchParams.toString());
      if (search) params.set("search", search);
      else params.delete("search");

      router.push(`${pathname}?${params.toString()}`);
      if (onSearchChange) onSearchChange(search);
    }, 350);

    return () => clearTimeout(delay);
  }, [search, pathname, router, searchParams, onSearchChange]);

  const handleFilterChange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "Semua" && !value.includes("Semua ")) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleCategoryClick = (cat: string) => {
    if (onCategoryChange) {
      onCategoryChange(cat);
    }
    const params = new URLSearchParams(searchParams.toString());
    if (cat && cat !== "Semua") {
      params.set("category", cat);
    } else {
      params.delete("category");
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  const currentCategory = searchParams.get("category") || selectedCategory;

  return (
    <div className="bg-white p-4 rounded-2xl shadow-xs border border-slate-200/80 space-y-3.5">
      {/* Category Pills & Search Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const isActive = currentCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryClick(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#1e3a8a] text-white shadow-xs"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/80"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-[320px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Cari nama guru, NIP, atau mata pelajaran..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-slate-50/50 border-slate-200 h-9.5 text-xs font-medium"
          />
        </div>
      </div>

      {/* Secondary Filter Dropdowns */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Filter className="w-3 h-3" /> Filter:
          </span>

          <select
            className="h-8 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 outline-none cursor-pointer font-medium"
            value={statusVal}
            onChange={(e) => handleFilterChange("status", e.target.value)}
          >
            <option value="Semua">Status: Semua</option>
            <option value="Aktif">Aktif</option>
            <option value="Non-Aktif">Non-Aktif</option>
          </select>

          <select
            className="h-8 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 outline-none cursor-pointer font-medium"
            value={kelasVal}
            onChange={(e) => handleFilterChange("kelas", e.target.value)}
          >
            <option value="Semua Kelas">Kelas Ajar: Semua</option>
            {CLASS_LIST.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Menampilkan data berdasarkan filter terpilih
        </div>
      </div>
    </div>
  );
}
