import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login");
  }

  if (session.user.role !== "admin" && session.user.role !== "teacher") {
    redirect("/student/dashboard");
  }

  return (
    <div className="h-screen overflow-hidden flex bg-[#f8f9fa] font-sans">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden transition-all duration-300">
        <Topbar />
        <div className="p-4 sm:p-5 flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
