import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { GradeForm } from "./grade-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { DiscussionBoard } from "@/components/discussion-board";

export default async function AssignmentDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const assignment = await prisma.assignment.findUnique({
    where: { id: params.id },
    include: {
      submissions: {
        include: {
          student: true,
        },
        orderBy: {
          submitted_at: "desc",
        }
      },
      discussionReplies: {
        include: { user: true },
        orderBy: { createdAt: "asc" }
      }
    }
  });

  const session = await getServerSession(authOptions);

  if (!assignment) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <Link 
        href="/admin/assignments" 
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-md px-3 py-1.5 hover:bg-slate-50 hover:text-slate-900 transition-colors mb-6 shadow-sm w-fit"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Kelola Tugas
      </Link>

      <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-3xl font-bold text-slate-800 mb-4">{assignment.title}</h2>
        <p className="text-slate-600 whitespace-pre-wrap leading-relaxed">{assignment.description}</p>
        <div className="mt-6 inline-block bg-blue-50 px-4 py-2 rounded-md border border-blue-100">
          <p className="text-sm text-blue-700 font-medium">
            Tenggat Waktu: {assignment.deadline.toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })}
          </p>
        </div>
      </div>

      {/* Forum Diskusi & Partisipasi */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden min-h-[600px] flex flex-col p-6">
          <h3 className="text-xl font-semibold text-slate-800 mb-4">Forum Diskusi</h3>
          <DiscussionBoard 
            assignmentId={assignment.id} 
            currentUserId={session?.user?.id || ""} 
            currentUserName={session?.user?.name || "Guru Pengampu"}
            currentUserRole="admin"
            replies={assignment.discussionReplies} 
            pathToRevalidate={`/admin/assignments/${assignment.id}`}
            allowAttachment={false}
          />
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-fit">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Partisipasi Siswa</h3>
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {Array.from(new Set(assignment.discussionReplies.filter(r => r.user.role === 'student').map(r => r.user.id))).map(studentId => {
              const student = assignment.discussionReplies.find(r => r.userId === studentId)?.user;
              if (!student) return null;
              const replyCount = assignment.discussionReplies.filter(r => r.userId === studentId).length;
              return (
                <div key={studentId} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="font-medium text-slate-700">{student.name}</span>
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">{replyCount} balasan</span>
                </div>
              );
            })}
            {assignment.discussionReplies.filter(r => r.user.role === 'student').length === 0 && (
              <p className="text-sm text-slate-500 text-center py-4">Belum ada siswa yang berpartisipasi.</p>
            )}
          </div>
        </div>
      </div>

      {/* Tabel Penilaian */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-6">
        <div className="p-6 border-b border-slate-200 bg-slate-50">
          <h3 className="text-xl font-semibold text-slate-800">Daftar Pengumpulan & Penilaian</h3>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-semibold text-slate-700">Nama Siswa</TableHead>
              <TableHead className="font-semibold text-slate-700">Waktu Kumpul</TableHead>
              <TableHead className="font-semibold text-slate-700">File Jawaban</TableHead>
              <TableHead className="font-semibold text-slate-700 w-64">Nilai (0-100)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assignment.submissions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-10 text-slate-500">
                  Belum ada siswa yang mengumpulkan tugas ini.
                </TableCell>
              </TableRow>
            ) : (
              assignment.submissions.map((submission) => (
                <TableRow key={submission.id}>
                  <TableCell className="font-medium text-slate-800">{submission.student.name}</TableCell>
                  <TableCell className="text-slate-600">
                    {submission.submitted_at.toLocaleString('id-ID')}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      {submission.file_path && (
                        <div>
                          <a
                            href={submission.file_path || undefined}
                            target="_blank"
                            rel="noreferrer"
                            download
                            className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 font-semibold underline underline-offset-4 text-xs"
                          >
                            📄 {submission.file_name || "Unduh Dokumen Tugas"}
                          </a>
                        </div>
                      )}
                      {submission.file_url && submission.file_url.startsWith("http") && (
                        <div>
                          <a
                            href={submission.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 font-semibold underline underline-offset-4 text-xs"
                          >
                            🔗 {submission.file_url}
                          </a>
                        </div>
                      )}
                      {!submission.file_path && submission.file_url && !submission.file_url.startsWith("http") && (
                        <div>
                          <a
                            href={submission.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 font-semibold underline underline-offset-4 text-xs"
                          >
                            📄 Lihat Dokumen
                          </a>
                        </div>
                      )}
                      {submission.notes && (
                        <p className="text-[11px] text-slate-500 italic bg-slate-50 p-1.5 rounded border border-slate-100 mt-1">
                          Catatan: &ldquo;{submission.notes}&rdquo;
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <GradeForm 
                      submissionId={submission.id} 
                      currentGrade={submission.grade} 
                      assignmentId={assignment.id} 
                      studentId={submission.student.id}
                      assignmentTitle={assignment.title}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
