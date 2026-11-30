"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitAssignment } from "./actions";
import { Link as LinkIcon, Send } from "lucide-react";

export function SubmissionForm({ assignmentId }: { assignmentId: string }) {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      await submitAssignment(formData);
    } catch (error) {
      console.error(error);
      alert("Gagal mengirim tugas. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 flex gap-3">
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <div className="relative flex-1">
        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
          <LinkIcon className="w-4 h-4" />
        </div>
        <Input 
          type="url" 
          name="url" 
          required 
          className="pl-9"
          placeholder="Masukkan tautan jawaban (mis. Google Drive)" 
        />
      </div>
      <Button type="submit" disabled={loading} className="bg-slate-900 hover:bg-slate-800 text-white min-w-[150px]">
        {loading ? "Mengirim..." : <><Send className="w-4 h-4 mr-2" /> Kirim Jawaban</>}
      </Button>
    </form>
  );
}
