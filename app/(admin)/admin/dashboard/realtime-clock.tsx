"use client";

import { useEffect, useState } from "react";
import { Calendar, Clock } from "lucide-react";

export function RealtimeClock() {
  const [mounted, setMounted] = useState(false);
  const [time, setTime] = useState<Date | null>(null);

  useEffect(() => {
    setMounted(true);
    setTime(new Date());

    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  if (!mounted || !time) {
    return (
      <div className="w-full h-[32px] bg-black/20 backdrop-blur-md border border-white/15 rounded-lg px-2.5 flex items-center justify-between text-white/70 animate-pulse text-[11px]">
        <span className="flex items-center gap-1.5">
          <Calendar className="w-3 h-3 text-blue-200" />
          Memuat...
        </span>
        <span className="flex items-center gap-1 font-mono text-[11px]">
          <Clock className="w-3 h-3 text-blue-200" />
          --:--:--
        </span>
      </div>
    );
  }

  // Format tanggal Indonesia: contoh: "Sabtu, 17 Okt 2026"
  const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", 
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
  ];

  const dayName = dayNames[time.getDay()];
  const dateNum = time.getDate();
  const monthName = monthNames[time.getMonth()];
  const year = time.getFullYear();
  const dateFormatted = `${dayName}, ${dateNum} ${monthName} ${year}`;

  // Format waktu jam, menit, detik: contoh "09:55:04"
  const hours = String(time.getHours()).padStart(2, "0");
  const minutes = String(time.getMinutes()).padStart(2, "0");
  const seconds = String(time.getSeconds()).padStart(2, "0");
  const timeFormatted = `${hours}:${minutes}:${seconds}`;

  return (
    <div className="w-full bg-black/25 hover:bg-black/30 backdrop-blur-md border border-white/15 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-white shadow-inner transition-colors duration-200">
      {/* Kolom Tanggal */}
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-blue-100 whitespace-nowrap">
        <Calendar className="w-3 h-3 text-blue-300 shrink-0" />
        <span>{dateFormatted}</span>
      </div>

      <span className="h-3 w-px bg-white/20 shrink-0 mx-1" />

      {/* Kolom Waktu Realtime (Jam : Menit : Detik) */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
        </span>
        <Clock className="w-3 h-3 text-blue-300 shrink-0 ml-0.5" />
        <span className="font-mono font-bold text-[11.5px] text-white tracking-tight">
          {timeFormatted}
        </span>
        <span className="text-[9px] font-bold text-blue-200 bg-white/15 px-1 py-0.2 rounded">
          WIB
        </span>
      </div>
    </div>
  );
}
