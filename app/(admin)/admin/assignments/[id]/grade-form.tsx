"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitGrade } from "./actions";

export function GradeForm({ 
  submissionId, 
  currentGrade, 
  assignmentId,
  studentId,
  assignmentTitle
}: { 
  submissionId: string; 
  currentGrade: number | null;
  assignmentId: string;
  studentId: string;
  assignmentTitle: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      await submitGrade(formData);
    } catch (error) {
      console.error(error);
      alert("Gagal menyimpan nilai");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 items-center">
      <input type="hidden" name="submissionId" value={submissionId} />
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <input type="hidden" name="studentId" value={studentId} />
      <input type="hidden" name="assignmentTitle" value={assignmentTitle} />
      <Input 
        type="number" 
        name="grade" 
        defaultValue={currentGrade ?? ""} 
        min={0} 
        max={100} 
        required 
        className="w-20"
        placeholder="0"
      />
      <Button type="submit" size="sm" disabled={loading} className="bg-blue-600 hover:bg-blue-700 text-white">
        Simpan
      </Button>
    </form>
  );
}
