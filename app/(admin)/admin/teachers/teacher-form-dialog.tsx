"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { UserPlus, Loader2, BookOpen, School, KeyRound, Plus, Check } from "lucide-react";
import { CLASS_LIST } from "@/lib/constants";
import { Teacher, SubjectItem } from "./types";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import { toast } from "sonner";

const MySwal = withReactContent(Swal);

interface TeacherFormDialogProps {
  teacherToEdit?: Teacher | null;
  isOpen?: boolean;
  onClose?: () => void;
  onSuccess?: () => void;
  triggerButton?: React.ReactNode;
  availableSubjects?: SubjectItem[];
}

const DEFAULT_SUBJECTS = [
  "PEMOGRAMAN WEB II",
  "MATEMATIKA",
  "IPA",
  "IPS",
  "SISTEM INFORMASI MANAJEMEN",
  "AGAMA ISLAM",
  "BAHASA INDONESIA",
  "BAHASA INGGRIS",
];

export function TeacherFormDialog({
  teacherToEdit,
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  onSuccess,
  triggerButton,
  availableSubjects = [],
}: TeacherFormDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledIsOpen !== undefined;
  const open = isControlled ? controlledIsOpen : internalOpen;
  const setOpen = (val: boolean) => {
    if (isControlled && controlledOnClose && !val) {
      controlledOnClose();
    } else {
      setInternalOpen(val);
    }
  };

  const isEdit = Boolean(teacherToEdit);

  // Form states
  const [name, setName] = useState("");
  const [nip, setNip] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("Laki-laki");
  const [status, setStatus] = useState("Aktif");
  const [homeroomClass, setHomeroomClass] = useState<string>("NONE");

  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [newSubjectInput, setNewSubjectInput] = useState("");
  const [isAddingNewSubject, setIsAddingNewSubject] = useState(false);
  const [loading, setLoading] = useState(false);

  // Pool of subjects
  const subjectList = Array.from(
    new Set([
      ...DEFAULT_SUBJECTS,
      ...availableSubjects.map((s) => s.name),
      ...selectedSubjects,
    ])
  );

  // Load existing data when editing
  useEffect(() => {
    if (teacherToEdit) {
      setName(teacherToEdit.name || "");
      setNip(teacherToEdit.nip || "");
      setEmail(teacherToEdit.email || "");
      setPhone(teacherToEdit.phone || "");
      setGender(teacherToEdit.gender || "Laki-laki");
      setStatus(teacherToEdit.status || "Aktif");
      setHomeroomClass(teacherToEdit.homeroomClass || "NONE");
      setSelectedSubjects(teacherToEdit.subjects || []);
      setSelectedClasses(teacherToEdit.assignedClasses || []);
      setPassword(""); // Blank unless admin wants to reset
    } else {
      // Reset form
      setName("");
      setNip("");
      setEmail("");
      setPassword("");
      setPhone("");
      setGender("Laki-laki");
      setStatus("Aktif");
      setHomeroomClass("NONE");
      setSelectedSubjects(["PEMOGRAMAN WEB II"]);
      setSelectedClasses(["X - IPA 1"]);
    }
  }, [teacherToEdit, open]);

  // Toggle subject selection
  const toggleSubject = (subj: string) => {
    if (selectedSubjects.includes(subj)) {
      setSelectedSubjects(selectedSubjects.filter((s) => s !== subj));
    } else {
      setSelectedSubjects([...selectedSubjects, subj]);
    }
  };

  // Toggle class selection
  const toggleClass = (cls: string) => {
    if (selectedClasses.includes(cls)) {
      setSelectedClasses(selectedClasses.filter((c) => c !== cls));
    } else {
      setSelectedClasses([...selectedClasses, cls]);
    }
  };

  // Add custom new subject
  const handleAddNewSubject = () => {
    const trimmed = newSubjectInput.trim().toUpperCase();
    if (!trimmed) return;
    if (!selectedSubjects.includes(trimmed)) {
      setSelectedSubjects([...selectedSubjects, trimmed]);
    }
    setNewSubjectInput("");
    setIsAddingNewSubject(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !nip.trim() || !email.trim()) {
      toast.error("Nama Lengkap, NIP, dan Email wajib diisi!");
      return;
    }

    if (selectedSubjects.length === 0) {
      toast.error("Pilih minimal satu mata pelajaran yang diampu!");
      return;
    }

    if (selectedClasses.length === 0) {
      toast.error("Pilih minimal satu kelas ajar!");
      return;
    }

    const payload = {
      id: teacherToEdit?.id,
      name: name.trim(),
      nip: nip.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      gender,
      status,
      homeroomClass: homeroomClass === "NONE" ? null : homeroomClass,
      subjects: selectedSubjects,
      assignedClasses: selectedClasses,
      password: password.trim() ? password.trim() : undefined,
    };

    const confirmText = isEdit
      ? "Apakah Anda yakin ingin memperbarui data guru ini?"
      : "Apakah data guru baru yang diinput sudah sesuai dan ingin disimpan?";

    MySwal.fire({
      title: confirmText,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: isEdit ? "Ya, Perbarui" : "Ya, Simpan Guru",
      cancelButtonText: "Batal",
      confirmButtonColor: "#1e3a8a",
    }).then(async (result) => {
      if (result.isConfirmed) {
        setLoading(true);
        MySwal.showLoading();

        try {
          const endpoint = "/api/admin/teachers";
          const method = isEdit ? "PUT" : "POST";

          const res = await fetch(endpoint, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

          const data = await res.json();

          if (!res.ok || !data.success) {
            throw new Error(data.error || "Gagal menyimpan data guru");
          }

          setOpen(false);
          MySwal.fire({
            title: "Berhasil!",
            text: isEdit
              ? "Data guru dan akun login berhasil diperbarui!"
              : "Guru baru dan akun login berhasil didaftarkan ke sistem!",
            icon: "success",
            confirmButtonColor: "#1e3a8a",
          });

          if (onSuccess) onSuccess();
        } catch (err: any) {
          console.error("Save teacher error:", err);
          MySwal.fire("Gagal!", err?.message || "Terjadi kesalahan sistem", "error");
        } finally {
          setLoading(false);
        }
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {triggerButton ? (
        <div onClick={() => setOpen(true)} className="inline-block cursor-pointer">
          {triggerButton}
        </div>
      ) : (
        <Button
          type="button"
          onClick={() => setOpen(true)}
          className="bg-[#1e3a8a] hover:bg-blue-900 text-white h-10 px-4 shadow-sm font-semibold text-[13px] cursor-pointer"
        >
          <UserPlus className="w-4 h-4 mr-2" /> + Tambah Guru
        </Button>
      )}

      <DialogContent className="sm:max-w-[760px] max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <DialogHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
              <School className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-slate-900">
                {isEdit ? "Edit Data Guru & Akun Login" : "Tambah Data Guru Baru"}
              </DialogTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEdit
                  ? "Perbarui profil pengajar, penugasan mata pelajaran, atau ubah kredensial login."
                  : "Daftarkan tenaga pendidik baru beserta penugasan kelas dan akun login LMS."}
              </p>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          {/* Section 1: Data Identitas Guru */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <span>👤 1. Identitas Lengkap Guru</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="name" className="text-xs font-bold text-slate-700">
                  Nama Lengkap & Gelar <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="name"
                  required
                  placeholder="Cth: Dr. Revinka Ayu S.Kom., M.Kom"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 text-sm bg-slate-50/50"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="nip" className="text-xs font-bold text-slate-700">
                  NIP (Nomor Induk Pegawai) <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="nip"
                  required
                  placeholder="Cth: 19830415 200902 2 005"
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  className="h-10 text-sm font-mono bg-slate-50/50"
                />
                <p className="text-[11px] text-slate-400">
                  Digunakan sebagai identitas unik & username alternatif login.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gender" className="text-xs font-bold text-slate-700">
                  Jenis Kelamin
                </Label>
                <select
                  id="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full h-10 px-3 bg-slate-50/50 border border-slate-200 rounded-lg text-sm text-slate-800 outline-none cursor-pointer"
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-xs font-bold text-slate-700">
                  Nomor Telepon / WhatsApp
                </Label>
                <Input
                  id="phone"
                  placeholder="Cth: 0812-3456-7890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10 text-sm bg-slate-50/50"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="status" className="text-xs font-bold text-slate-700">
                  Status Keaktifan
                </Label>
                <select
                  id="status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full h-10 px-3 bg-slate-50/50 border border-slate-200 rounded-lg text-sm text-slate-800 outline-none cursor-pointer"
                >
                  <option value="Aktif">Aktif Mengajar</option>
                  <option value="Non-Aktif">Non-Aktif / Cuti</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Penugasan Mata Pelajaran */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-600" /> 2. Mata Pelajaran yang Diampu{" "}
                <span className="text-rose-500">*</span>
              </h4>
              <button
                type="button"
                onClick={() => setIsAddingNewSubject(!isAddingNewSubject)}
                className="text-xs text-blue-700 hover:text-blue-800 font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Mapel Baru
              </button>
            </div>

            {isAddingNewSubject && (
              <div className="flex items-center gap-2 p-3 bg-blue-50/80 rounded-xl border border-blue-200">
                <Input
                  placeholder="Ketik nama mata pelajaran baru (mis: ROBOTIKA)..."
                  value={newSubjectInput}
                  onChange={(e) => setNewSubjectInput(e.target.value)}
                  className="h-9 text-xs bg-white uppercase font-semibold"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddNewSubject}
                  className="h-9 px-3 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shrink-0"
                >
                  Tambahkan
                </Button>
              </div>
            )}

            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-1">
              {subjectList.map((subj) => {
                const isSelected = selectedSubjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleSubject(subj)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
                      isSelected
                        ? "bg-blue-700 text-white border-blue-700 shadow-xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                    <span>{subj}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-400">
              Pilih satu atau lebih mata pelajaran yang diajar oleh guru ini.
            </p>
          </div>

          {/* Section 3: Penugasan Kelas Ajar & Wali Kelas */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <span>🏫 3. Penugasan Kelas Ajar & Wali Kelas</span>
            </h4>

            {/* Pilihan Wali Kelas */}
            <div className="space-y-1.5">
              <Label htmlFor="homeroomClass" className="text-xs font-bold text-slate-700">
                Wali Kelas (Opsional)
              </Label>
              <select
                id="homeroomClass"
                value={homeroomClass}
                onChange={(e) => setHomeroomClass(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50/50 border border-slate-200 rounded-lg text-sm text-slate-800 outline-none cursor-pointer"
              >
                <option value="NONE">— Bukan Wali Kelas —</option>
                {CLASS_LIST.map((cls) => (
                  <option key={cls} value={cls}>
                    Wali Kelas: {cls}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400">
                Guru yang dipilih sebagai wali kelas otomatis tertera pada tanda tangan E-Rapor kelas tersebut.
              </p>
            </div>

            {/* Pilihan Kelas Ajar (Multi-select) */}
            <div className="space-y-1.5 pt-1">
              <Label className="text-xs font-bold text-slate-700">
                Daftar Kelas Ajar <span className="text-rose-500">*</span>
              </Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto p-1">
                {CLASS_LIST.map((cls) => {
                  const isChecked = selectedClasses.includes(cls);
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => toggleClass(cls)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-between cursor-pointer border ${
                        isChecked
                          ? "bg-indigo-50 border-indigo-400 text-indigo-900 font-bold"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <span className="truncate">{cls}</span>
                      {isChecked && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section 4: Akun Login LMS */}
          <div className="space-y-3 pt-3 border-t border-slate-100 bg-slate-50/80 p-4 rounded-xl border">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-blue-600" /> 4. Akun Login Portal LMS
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-bold text-slate-700">
                  Email / Username Login <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  required
                  placeholder="guru@edurafli.sch.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 text-sm bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-bold text-slate-700">
                  Password Login {isEdit ? "(Kosongkan jika tidak diubah)" : <span className="text-rose-500">*</span>}
                </Label>
                <Input
                  id="password"
                  type="text"
                  placeholder={isEdit ? "•••••••• (Tetap sama)" : "Kosongkan untuk otomatis NIP"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 text-sm bg-white font-mono"
                />
                <p className="text-[11px] text-slate-500">
                  {isEdit
                    ? "Isi kolom ini jika ingin me-reset password guru."
                    : "Jika dikosongkan, default password otomatis menggunakan nomor NIP."}
                </p>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="h-10 px-5 text-sm font-semibold"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="h-10 px-6 bg-[#1e3a8a] hover:bg-blue-900 text-white font-semibold text-sm shadow-sm cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Menyimpan...
                </>
              ) : isEdit ? (
                "Perbarui Data Guru"
              ) : (
                "Simpan & Buat Akun"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
