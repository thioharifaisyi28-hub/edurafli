"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";

interface ChartData {
  name: string;
  tepatWaktu: number;
  terlambat: number;
}

interface SubmissionChartProps {
  data: ChartData[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const tepat = payload.find((p: any) => p.dataKey === "tepatWaktu")?.value || 0;
    const telat = payload.find((p: any) => p.dataKey === "terlambat")?.value || 0;
    const total = tepat + telat;

    return (
      <div className="bg-slate-900/95 backdrop-blur-md text-white p-3.5 rounded-xl shadow-xl border border-slate-700/60 text-xs space-y-2 min-w-[160px] animate-in fade-in zoom-in-95 duration-150">
        <div className="font-bold text-slate-200 border-b border-slate-800 pb-1 flex justify-between items-center">
          <span>{label}</span>
          <span className="text-[10px] text-slate-400 font-normal">Total: {total}</span>
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between text-blue-300">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-xs shadow-blue-500/50"></span> Tepat Waktu
            </span>
            <span className="font-bold text-white text-sm">{tepat}</span>
          </div>
          <div className="flex items-center justify-between text-indigo-300">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-300 shadow-xs shadow-sky-300/50"></span> Terlambat
            </span>
            <span className="font-bold text-white text-sm">{telat}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export function SubmissionChart({ data }: SubmissionChartProps) {
  return (
    <div className="h-60 w-full mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
          <defs>
            <linearGradient id="gradientTepat" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity={0.95} />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.85} />
            </linearGradient>
            <linearGradient id="gradientTelat" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7dd3fc" stopOpacity={0.95} />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.85} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />

          <XAxis 
            dataKey="name" 
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }}
            dy={8}
          />
          <YAxis 
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: '#94a3b8', fontWeight: 500 }}
            allowDecimals={false}
          />
          <Tooltip 
            cursor={{ fill: 'rgba(241, 245, 249, 0.6)', radius: 8 }}
            content={<CustomTooltip />}
          />
          <Bar 
            dataKey="tepatWaktu" 
            name="Tepat Waktu" 
            stackId="a" 
            fill="url(#gradientTepat)" 
            radius={[0, 0, 0, 0]} 
            barSize={40} 
          />
          <Bar 
            dataKey="terlambat" 
            name="Terlambat" 
            stackId="a" 
            fill="url(#gradientTelat)" 
            radius={[8, 8, 0, 0]} 
            barSize={40} 
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
