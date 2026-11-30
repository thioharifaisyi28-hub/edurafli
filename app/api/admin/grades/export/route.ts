import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      className = "Semua Kelas",
      settings = {
        attendance_weight: 20,
        assignment_weight: 80,
        min_passing_grade: 75,
        min_attendance_pct: 75,
      },
      summary = {
        totalStudents: 0,
        overallAverageGrade: 0,
        overallAverageAttendance: 0,
        passedStudentsCount: 0,
        warningStudentsCount: 0,
      },
      students = [],
    } = body;

    const nowStr = new Date().toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      dateStyle: "medium",
      timeStyle: "short",
    });

    const safeClassName = className.replace(/[^a-zA-Z0-9_-]/g, "_");
    const fileBaseName = `Rekap_Nilai_SmartGradebook_${safeClassName}_${new Date().toISOString().split("T")[0]}`;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "EduRafli";
    workbook.lastModifiedBy = "EduRafli Administrator";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Laporan Nilai & E-Rapor", {
      views: [{ showGridLines: true }],
      pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });

    sheet.columns = [
      { key: "no", width: 6 },
      { key: "nis", width: 14 },
      { key: "name", width: 28 },
      { key: "classMajor", width: 16 },
      { key: "attendanceScore", width: 16 },
      { key: "attendancePoints", width: 16 },
      { key: "assignmentProgress", width: 18 },
      { key: "assignmentAvg", width: 16 },
      { key: "assignmentPoints", width: 16 },
      { key: "finalGrade", width: 14 },
      { key: "gradeLetter", width: 12 },
      { key: "status", width: 22 },
      { key: "reasons", width: 34 },
    ];

    // ROW 1 & 2: Header Title Banner (Merged A1:M2)
    sheet.mergeCells("A1:M2");
    const banner = sheet.getCell("A1");
    banner.value = "EDURAFLI - LAPORAN NILAI & E-RAPOR AKADEMIK SISWA";
    banner.font = { name: "Segoe UI", size: 15, bold: true, color: { argb: "FFFFFFFF" } };
    banner.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
    banner.alignment = { horizontal: "center", vertical: "middle" };

    // ROW 3: Subtitle / Parameter Metadata Bar (Merged A3:M3)
    sheet.mergeCells("A3:M3");
    const sub = sheet.getCell("A3");
    sub.value = `FILTER KELAS: ${className.toUpperCase()}   |   BOBOT PENILAIAN: KEHADIRAN ${settings.attendance_weight}% + TUGAS ${settings.assignment_weight}%   |   KKM: ${settings.min_passing_grade}   |   WAKTU UNDUH: ${nowStr} WIB`;
    sub.font = { name: "Segoe UI", size: 9.5, bold: true, color: { argb: "FF1E40AF" } };
    sub.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFF6FF" } };
    sub.alignment = { horizontal: "center", vertical: "middle" };
    sub.border = { bottom: { style: "medium", color: { argb: "FF93C5FD" } } };

    // ROW 4: Spacer
    sheet.getRow(4).height = 10;

    // ROW 5 & 6: Summary KPI Cards
    // B5: TOTAL SISWA
    sheet.getCell("B5").value = "TOTAL SISWA";
    sheet.getCell("B5").font = { name: "Segoe UI", size: 8.5, bold: true, color: { argb: "FF64748B" } };
    sheet.getCell("B5").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("B5").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
    sheet.getCell("B6").value = `${summary.totalStudents} Siswa`;
    sheet.getCell("B6").font = { name: "Segoe UI", size: 12, bold: true, color: { argb: "FF0F172A" } };
    sheet.getCell("B6").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("B6").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };

    // C5:D5 merged: RATA-RATA NILAI
    sheet.mergeCells("C5:D5");
    sheet.mergeCells("C6:D6");
    sheet.getCell("C5").value = "RATA-RATA NILAI AKHIR";
    sheet.getCell("C5").font = { name: "Segoe UI", size: 8.5, bold: true, color: { argb: "FF1E40AF" } };
    sheet.getCell("C5").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("C5").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDBEAFE" } };
    sheet.getCell("C6").value = `${summary.overallAverageGrade} Poin`;
    sheet.getCell("C6").font = { name: "Segoe UI", size: 12, bold: true, color: { argb: "FF1D4ED8" } };
    sheet.getCell("C6").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("C6").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFF6FF" } };

    // E5:F5 merged: RATA-RATA KEHADIRAN
    sheet.mergeCells("E5:F5");
    sheet.mergeCells("E6:F6");
    sheet.getCell("E5").value = "RATA-RATA KEHADIRAN";
    sheet.getCell("E5").font = { name: "Segoe UI", size: 8.5, bold: true, color: { argb: "FF166534" } };
    sheet.getCell("E5").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("E5").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDCFCE7" } };
    sheet.getCell("E6").value = `${summary.overallAverageAttendance}%`;
    sheet.getCell("E6").font = { name: "Segoe UI", size: 12, bold: true, color: { argb: "FF15803D" } };
    sheet.getCell("E6").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("E6").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0FDF4" } };

    // G5:H5 merged: SISWA LULUS / AMAN
    sheet.mergeCells("G5:H5");
    sheet.mergeCells("G6:H6");
    sheet.getCell("G5").value = "STATUS AMAN / LULUS";
    sheet.getCell("G5").font = { name: "Segoe UI", size: 8.5, bold: true, color: { argb: "FF166534" } };
    sheet.getCell("G5").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("G5").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDCFCE7" } };
    sheet.getCell("G6").value = `${summary.passedStudentsCount} Siswa`;
    sheet.getCell("G6").font = { name: "Segoe UI", size: 12, bold: true, color: { argb: "FF15803D" } };
    sheet.getCell("G6").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("G6").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0FDF4" } };

    // I5:K5 merged: RAWAN TIDAK LULUS
    sheet.mergeCells("I5:K5");
    sheet.mergeCells("I6:K6");
    sheet.getCell("I5").value = "EARLY WARNING / RAWAN";
    sheet.getCell("I5").font = { name: "Segoe UI", size: 8.5, bold: true, color: { argb: "FF991B1B" } };
    sheet.getCell("I5").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("I5").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEE2E2" } };
    sheet.getCell("I6").value = `${summary.warningStudentsCount} Siswa Perlu Perhatian`;
    sheet.getCell("I6").font = { name: "Segoe UI", size: 11, bold: true, color: { argb: "FFDC2626" } };
    sheet.getCell("I6").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("I6").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF2F2" } };

    // Apply borders to KPI
    ["B5", "B6", "C5", "C6", "D5", "D6", "E5", "E6", "F5", "F6", "G5", "G6", "H5", "H6", "I5", "I6", "J5", "J6", "K5", "K6"].forEach((pos) => {
      sheet.getCell(pos).border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
    });

    // ROW 7: Spacer
    sheet.getRow(7).height = 12;

    // ROW 8: Data Table Header
    const headerRow = sheet.getRow(8);
    headerRow.height = 30;
    const headers = [
      "NO",
      "NIS",
      "NAMA LENGKAP SISWA",
      "KELAS",
      "KEHADIRAN (%)",
      `POIN HADIR (${settings.attendance_weight}%)`,
      "PROGRES TUGAS",
      "RATA-RATA TUGAS",
      `POIN TUGAS (${settings.assignment_weight}%)`,
      "NILAI AKHIR",
      "PREDIKAT",
      "STATUS AKADEMIK",
      "CATATAN / PENYEBAB RAWAN",
    ];

    headers.forEach((val, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = val;
      cell.font = { name: "Segoe UI", size: 9, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E293B" } };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      cell.border = {
        top: { style: "medium", color: { argb: "FF0F172A" } },
        left: { style: "thin", color: { argb: "FF334155" } },
        bottom: { style: "medium", color: { argb: "FF0F172A" } },
        right: { style: "thin", color: { argb: "FF334155" } },
      };
    });

    // ROW 9+: Data Rows
    students.forEach((s: any, idx: number) => {
      const rowNum = 9 + idx;
      const row = sheet.getRow(rowNum);
      row.height = 24;

      const isEven = idx % 2 === 0;
      const baseRowBg = isEven ? "FFFFFFFF" : "FFF8FAFC";

      // Predicate color
      let predBg = "FFDCFCE7";
      let predText = "FF15803D";
      if (s.gradeLetter === "B") {
        predBg = "FFDBEAFE";
        predText = "FF1E40AF";
      } else if (s.gradeLetter === "C") {
        predBg = "FFFEF3C7";
        predText = "FFB45309";
      } else if (s.gradeLetter === "D") {
        predBg = "FFFEE2E2";
        predText = "FFB91C1C";
      }

      // Status color
      const statusBg = s.isWarning ? "FFFEE2E2" : "FFDCFCE7";
      const statusText = s.isWarning ? "FFB91C1C" : "FF15803D";

      // Col 1: NO
      row.getCell(1).value = idx + 1;
      row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(1).font = { name: "Segoe UI", size: 9, color: { argb: "FF64748B" } };
      row.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 2: NIS
      row.getCell(2).value = s.nis || "-";
      row.getCell(2).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(2).font = { name: "Segoe UI", size: 9.5, bold: true, color: { argb: "FF1E40AF" } };
      row.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 3: NAMA
      row.getCell(3).value = s.name;
      row.getCell(3).alignment = { horizontal: "left", vertical: "middle" };
      row.getCell(3).font = { name: "Segoe UI", size: 9.5, bold: true, color: { argb: "FF0F172A" } };
      row.getCell(3).fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 4: KELAS
      row.getCell(4).value = s.classMajor;
      row.getCell(4).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(4).font = { name: "Segoe UI", size: 9, color: { argb: "FF334155" } };
      row.getCell(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 5: % HADIR
      row.getCell(5).value = `${s.attendance.score}%`;
      row.getCell(5).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(5).font = { name: "Segoe UI", size: 9.5, color: { argb: "FF166534" } };
      row.getCell(5).fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 6: POIN HADIR
      row.getCell(6).value = s.attendance.points;
      row.getCell(6).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(6).font = { name: "Segoe UI", size: 9.5, bold: true, color: { argb: "FF334155" } };
      row.getCell(6).fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 7: PROGRES TUGAS
      row.getCell(7).value = `${s.assignments.completedCount}/${s.assignments.totalCount} Selesai`;
      row.getCell(7).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(7).font = { name: "Segoe UI", size: 9, color: { argb: "FF475569" } };
      row.getCell(7).fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 8: RATA-RATA TUGAS
      row.getCell(8).value = s.assignments.average;
      row.getCell(8).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(8).font = { name: "Segoe UI", size: 9.5, color: { argb: "FF1E40AF" } };
      row.getCell(8).fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 9: POIN TUGAS
      row.getCell(9).value = s.assignments.points;
      row.getCell(9).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(9).font = { name: "Segoe UI", size: 9.5, bold: true, color: { argb: "FF334155" } };
      row.getCell(9).fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 10: NILAI AKHIR
      row.getCell(10).value = s.finalGrade;
      row.getCell(10).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(10).font = { name: "Segoe UI", size: 11, bold: true, color: { argb: s.finalGrade >= settings.min_passing_grade ? "FF166534" : "FFDC2626" } };
      row.getCell(10).fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 11: PREDIKAT (Badge)
      row.getCell(11).value = s.gradeLetter;
      row.getCell(11).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(11).font = { name: "Segoe UI", size: 10, bold: true, color: { argb: predText } };
      row.getCell(11).fill = { type: "pattern", pattern: "solid", fgColor: { argb: predBg } };

      // Col 12: STATUS AKADEMIK
      row.getCell(12).value = s.warningStatus;
      row.getCell(12).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(12).font = { name: "Segoe UI", size: 9.5, bold: true, color: { argb: statusText } };
      row.getCell(12).fill = { type: "pattern", pattern: "solid", fgColor: { argb: statusBg } };

      // Col 13: REASONS / CATATAN
      row.getCell(13).value = s.warningReasons.length > 0 ? s.warningReasons.join("; ") : "Memenuhi seluruh kriteria kelulusan";
      row.getCell(13).alignment = { horizontal: "left", vertical: "middle" };
      row.getCell(13).font = { name: "Segoe UI", size: 8.5, italic: true, color: { argb: s.isWarning ? "FF991B1B" : "FF64748B" } };
      row.getCell(13).fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      for (let c = 1; c <= 13; c++) {
        row.getCell(c).border = {
          top: { style: "thin", color: { argb: "FFE2E8F0" } },
          left: { style: "thin", color: { argb: "FFE2E8F0" } },
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };
      }
    });

    const lastDataRow = 8 + students.length;
    const footerRowNum = lastDataRow + 2;
    sheet.mergeCells(`A${footerRowNum}:M${footerRowNum}`);
    const footerCell = sheet.getCell(`A${footerRowNum}`);
    footerCell.value = `Laporan resmi digenerate otomatis oleh EduRafli pada ${nowStr} WIB. Keabsahan data terdaftar pada basis data sistem.`;
    footerCell.font = { name: "Segoe UI", size: 8.5, italic: true, color: { argb: "FF94A3B8" } };
    footerCell.alignment = { horizontal: "center", vertical: "middle" };

    const buffer = await workbook.xlsx.writeBuffer();
    const respHeaders = new Headers();
    respHeaders.set("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    respHeaders.set("Content-Disposition", `attachment; filename="${fileBaseName}.xlsx"`);

    return new NextResponse(buffer, { status: 200, headers: respHeaders });
  } catch (error: any) {
    console.error("Export grades error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal mengexport file nilai" },
      { status: 500 }
    );
  }
}
