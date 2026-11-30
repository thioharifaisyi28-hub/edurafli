"use client";

import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <Button 
      onClick={() => window.print()} 
      className="bg-[#1e3a8a] hover:bg-blue-900 text-white shadow-sm font-semibold h-9 px-4 text-xs"
    >
      <Printer className="w-4 h-4 mr-2" />
      Cetak Laporan
    </Button>
  );
}
