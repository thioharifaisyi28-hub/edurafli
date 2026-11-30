"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRouter } from "next/navigation";

export function TaskSelector({ 
  assignments, 
  currentTaskId 
}: { 
  assignments: { id: string, title: string }[],
  currentTaskId?: string
}) {
  const router = useRouter();

  return (
    <div className="space-y-2 mb-4">
      <label className="text-sm font-semibold text-slate-700">Pilih Tugas yang Ingin Dikumpulkan <span className="text-rose-500">*</span></label>
      <Select 
        value={currentTaskId || ""} 
        onValueChange={(val) => router.push(`/student/study-room?taskId=${val}`)}
      >
        <SelectTrigger className="w-full bg-slate-50/50 border-slate-200 h-11">
          <SelectValue placeholder="Pilih tugas..." />
        </SelectTrigger>
        <SelectContent>
          {assignments.map(a => (
            <SelectItem key={a.id} value={a.id}>
              {a.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
