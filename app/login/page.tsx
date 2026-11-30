"use client";

import { useState } from "react";
import { signIn, getSession, useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AtSign, Lock, Eye, EyeOff, ArrowRight, GraduationCap } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const { data: session } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError(res.error === "CredentialsSignin" ? "Email atau kata sandi tidak valid" : res.error);
        setLoading(false);
      } else if (res?.ok) {
        const currentSession = await getSession();
        const targetPath = currentSession?.user?.role === "student" ? "/student/dashboard" : "/admin/dashboard";
        window.location.href = targetPath;
      }
    } catch {
      setError("Terjadi kesalahan saat masuk. Silakan coba lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 font-sans p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-8 sm:p-10">
        
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-sm">
            <GraduationCap className="text-blue-600 w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">EduRafli</h1>
          <p className="text-sm text-slate-500">Silakan masuk ke akun EduRafli Anda</p>
        </div>

        {session?.user && (
          <div className="mb-6 p-3.5 rounded-xl border border-blue-200 bg-blue-50/80 text-left">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                {session.user.role === "admin" ? "👨‍🏫" : "🎓"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-blue-900 font-bold truncate">
                  {session.user.name}
                </p>
                <p className="text-[11px] text-blue-700">
                  Sesi Aktif: {session.user.role === "admin" ? "Guru / Admin" : "Siswa"}
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Link
                href={session.user.role === "student" ? "/student/dashboard" : "/admin/dashboard"}
                className="flex-1 text-center py-1.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-2xs transition-colors"
              >
                Lanjutkan ke Dashboard →
              </Link>
              <button
                type="button"
                onClick={() => signOut({ redirect: false })}
                className="py-1.5 px-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                Ganti Akun
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          {error && (
            <div className="text-sm font-medium text-rose-600 bg-rose-50 px-4 py-3 rounded-md border border-rose-100 text-center">
              {error}
            </div>
          )}
          
          <div className="space-y-2">
            <Label htmlFor="email" className="text-slate-700 font-medium">Email, NIS Siswa, atau NIP Guru</Label>
            <div className="relative">
              <AtSign className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input 
                id="email" 
                type="text" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
                placeholder="Masukkan Email, NIS Siswa, atau NIP Guru" 
                className="pl-10 border-slate-300 focus-visible:ring-blue-600 h-11 text-sm font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-slate-700 font-medium">Password</Label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input 
                id="password" 
                type={showPassword ? "text" : "password"} 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
                placeholder="••••••••••••" 
                className="pl-10 pr-10 border-slate-300 focus-visible:ring-blue-600 h-11"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <input 
                type="checkbox" 
                id="remember" 
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer" 
              />
              <Label htmlFor="remember" className="text-sm font-normal text-slate-600 cursor-pointer">
                Ingat saya
              </Label>
            </div>
            <Link href="#" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
              Lupa Password?
            </Link>
          </div>

          <Button 
            type="submit" 
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors h-11 flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            {loading ? "Memverifikasi..." : (
              <>
                Masuk ke Portal <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-100 text-center space-y-1">
          <p className="text-xs text-slate-400">
            Copyright © 2026 LMS • EduRafli
          </p>
        </div>
      </div>
    </div>
  );
}
