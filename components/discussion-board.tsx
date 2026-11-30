"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { addDiscussionReply } from "@/app/actions/discussion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, User as UserIcon, Paperclip, CheckCircle, Reply as ReplyIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SubmissionForm } from "@/app/(student)/student/study-room/submission-form";
import { toast } from "sonner";

export interface DiscussionReplyItem {
  id: string;
  content: string;
  createdAt: string | Date;
  userId: string;
  assignmentId?: string;
  user?: {
    id?: string;
    name?: string;
    role?: string;
  };
}

export function DiscussionBoard({ 
  assignmentId, 
  currentUserId, 
  currentUserName,
  currentUserRole,
  replies = [], 
  pathToRevalidate,
  isSubmitted,
  submission,
  allowAttachment = true,
  onReplyAdded,
}: { 
  assignmentId: string;
  currentUserId: string;
  currentUserName?: string;
  currentUserRole?: string;
  replies?: DiscussionReplyItem[];
  pathToRevalidate: string;
  isSubmitted?: boolean;
  submission?: any;
  allowAttachment?: boolean;
  onReplyAdded?: (reply: DiscussionReplyItem) => void;
}) {
  const router = useRouter();
  const { data: session } = useSession();

  // Local state for messages to allow instant optimistic updates
  const [messages, setMessages] = useState<DiscussionReplyItem[]>(replies || []);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [isReplying, setIsReplying] = useState(false);

  // Auto-scroll ref
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Sync state if replies prop changes from parent
  useEffect(() => {
    if (replies) {
      setMessages(replies);
    }
  }, [replies]);

  // Smooth scroll to bottom function
  const scrollToBottom = (smooth = true) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({
        behavior: smooth ? "smooth" : "auto",
        block: "nearest",
      });
    }
  };

  // Auto scroll whenever new message is added or list length changes
  useEffect(() => {
    scrollToBottom(true);
  }, [messages.length]);

  // Scroll to bottom when opening the reply form
  useEffect(() => {
    if (isReplying) {
      const timer = setTimeout(() => scrollToBottom(true), 100);
      return () => clearTimeout(timer);
    }
  }, [isReplying]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;

    setLoading(true);

    // 1. Optimistic Update
    const tempId = `temp-${Date.now()}`;
    const authorName =
      currentUserName ||
      session?.user?.name ||
      (currentUserRole === "admin" || currentUserId === "admin" ? "Guru Pengampu" : "Saya");
    const authorRole =
      currentUserRole ||
      session?.user?.role ||
      (currentUserId === "admin" ? "admin" : "student");

    const optimisticMessage: DiscussionReplyItem = {
      id: tempId,
      content: trimmed,
      createdAt: new Date().toISOString(),
      userId: currentUserId,
      assignmentId,
      user: {
        id: currentUserId,
        name: authorName,
        role: authorRole,
      },
    };

    // Instant UI update
    setMessages((prev) => [...prev, optimisticMessage]);

    // Reset input immediately
    setContent("");
    setIsReplying(false);

    // Notify parent if listener exists
    if (onReplyAdded) {
      onReplyAdded(optimisticMessage);
    }

    try {
      // 2. Server Action call
      const res = await addDiscussionReply(assignmentId, currentUserId, trimmed, pathToRevalidate);

      if (res?.reply) {
        // Replace optimistic placeholder with real server reply
        setMessages((prev) =>
          prev.map((msg) => (msg.id === tempId ? res.reply : msg))
        );
      }

      // 3. Success Toast Notification
      toast.success("✅ Pesan berhasil dikirim!");

      // Refresh server state in background
      router.refresh();
    } catch (err: any) {
      console.error("Discussion submit error:", err);
      // Rollback optimistic update
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
      // Restore unsent content
      setContent(trimmed);
      setIsReplying(true);
      // Error Toast Notification
      toast.error("❌ Gagal mengirim pesan, silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col space-y-4">
      <div 
        ref={scrollContainerRef}
        className="flex-1 bg-slate-50 border border-slate-100 rounded-lg p-4 overflow-y-auto space-y-4 max-h-[400px] scroll-smooth"
      >
        {messages.length === 0 ? (
          <p className="text-center text-slate-500 my-10">Belum ada diskusi. Jadilah yang pertama berkomentar!</p>
        ) : (
          messages.map((reply) => {
            const isMe = reply.userId === currentUserId || (reply.user?.id && reply.user.id === currentUserId);
            return (
              <div key={reply.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                  <UserIcon className="w-4 h-4" />
                </div>
                <div className={`max-w-[80%] p-3.5 rounded-2xl shadow-2xs ${isMe ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'}`}>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    <span className={`text-xs font-bold ${isMe ? 'text-white' : 'text-slate-900'}`}>
                      {reply.user?.name || (isMe ? "Saya" : "Pengguna")}
                    </span>
                    <span className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded border ${
                      reply.user?.role === 'admin' 
                        ? (isMe ? 'bg-indigo-500/30 text-indigo-100 border-indigo-400/30' : 'bg-indigo-50 text-indigo-700 border-indigo-200')
                        : (isMe ? 'bg-blue-500/30 text-blue-100 border-blue-400/30' : 'bg-blue-50 text-blue-700 border-blue-200')
                    }`}>
                      {reply.user?.role === 'admin' ? '👨‍🏫 Guru' : '🎓 Siswa'}
                    </span>
                    <span className={`text-[10px] ${isMe ? 'text-blue-200' : 'text-slate-400'}`}>
                      • {new Date(reply.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">{reply.content}</p>
                </div>
              </div>
            );
          })
        )}
        {/* Invisible anchor element for auto-scroll */}
        <div ref={messagesEndRef} />
      </div>

      {!isReplying ? (
        <div className="flex justify-end pt-2 pb-2">
          <Button 
            type="button"
            onClick={() => setIsReplying(true)} 
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-6 cursor-pointer shadow-2xs"
          >
            <ReplyIcon className="w-4 h-4 mr-2" /> Balas Diskusi
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 pt-2 pb-4">
          <Textarea 
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Tulis jawaban, balasan, atau pertanyaan di sini..."
            className="resize-y min-h-[100px] w-full bg-white border-slate-300 text-xs sm:text-sm"
            required
            autoFocus
          />
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button 
                type="submit" 
                disabled={loading || !content.trim()} 
                className="bg-[#1e3a8a] hover:bg-blue-900 px-8 text-white font-bold cursor-pointer shadow-2xs"
              >
                {loading ? "Mengirim..." : (
                  <>
                    <Send className="w-4 h-4 mr-2" /> Kirim
                  </>
                )}
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => { setContent(""); setIsReplying(false); }}
                className="cursor-pointer"
              >
                Batal
              </Button>
            </div>

            {allowAttachment && (
              <Dialog>
                <DialogTrigger render={
                  <Button type="button" variant="outline" className={`${isSubmitted ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800' : 'text-slate-600 hover:text-blue-700'}`}>
                    {isSubmitted ? (
                      <><CheckCircle className="w-4 h-4 mr-2" /> Terkumpul</>
                    ) : (
                      <><Paperclip className="w-4 h-4 mr-2" /> Lampirkan File</>
                    )}
                  </Button>
                } />
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{isSubmitted ? "File yang Terkumpul" : "Upload Dokumen / Link Sumber"}</DialogTitle>
                    <DialogDescription>
                      {isSubmitted ? "Kamu sudah mengumpulkan lampiran untuk tugas ini." : "Lampirkan dokumen hasil pengerjaan atau link Google Drive sebagai jawaban tugasmu."}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="py-4">
                    {isSubmitted ? (
                      <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-100 flex flex-col gap-2">
                        <p className="text-emerald-800 text-sm font-medium">Jawaban telah dikirim pada {submission.submitted_at.toLocaleString('id-ID')}</p>
                        <a href={submission.file_url} target="_blank" rel="noreferrer" className="text-emerald-700 underline text-sm">Lihat Lampiran</a>
                      </div>
                    ) : (
                      <SubmissionForm assignmentId={assignmentId} />
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
