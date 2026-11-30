import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { CreateForm } from "../../create/create-form";
import { Pencil } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EditAssignmentPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params;
  const assignmentId = resolvedParams.id;

  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId }
  });

  if (!assignment) {
    notFound();
  }

  return (
    <div className="h-full w-full max-w-[1000px] mx-auto flex flex-col overflow-hidden font-sans [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
      <div className="flex flex-col mb-2 shrink-0">
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-50 text-amber-700 text-xs font-semibold mb-2 w-fit">
          <Pencil className="w-4 h-4" />
          Mode Edit
        </div>
        <h2 className="text-[28px] font-bold text-slate-900 mb-1 tracking-tight">Edit Tugas: {assignment.title}</h2>
        <p className="text-slate-500 text-sm">Perbarui instruksi pengerjaan tugas, sesuaikan tenggat waktu, atau ubah materi instruksional untuk siswa.</p>
      </div>

      <CreateForm initialData={assignment} />
    </div>
  );
}
