"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CLASS_LIST } from "@/lib/constants";
import { Filter } from "lucide-react";

export function ClassFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentClass = searchParams.get("targetClass") || "ALL";

  const handleClassChange = (value: string | null) => {
    if (!value) return;
    const params = new URLSearchParams(searchParams.toString());
    if (value === "ALL") {
      params.delete("targetClass");
    } else {
      params.set("targetClass", value);
    }
    
    // Gunakan router.push untuk memperbarui URL
    router.push(`?${params.toString()}`);
  };

  return (
    <div className="flex items-center gap-2">
      <Filter className="w-4 h-4 text-slate-500 hidden sm:block" />
      <Select value={currentClass} onValueChange={handleClassChange}>
        <SelectTrigger className="w-[180px] h-10 bg-white border-slate-200 shadow-sm">
          <SelectValue placeholder="Semua Kelas" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Semua Kelas</SelectItem>
          {CLASS_LIST.map((cls) => (
            <SelectItem key={cls} value={cls}>
              {cls}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
