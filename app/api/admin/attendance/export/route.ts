import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

function formatIndonesianDate(dateStr: string) {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return `${d} ${MONTH_NAMES[m - 1]} ${y}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      className = "Kelas",
      attendance_date = "",
      format = "xlsx",
      students = [],
      summary = {
        total: 0,
        hadir: 0,
        izin: 0,
        sakit: 0,
        alfa: 0,
        percentage: 0,
      },
    } = body;

    const formattedDate = formatIndonesianDate(attendance_date);
    const nowStr = new Date().toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      dateStyle: "medium",
      timeStyle: "short",
    });

    const safeClassName = className.replace(/[^a-zA-Z0-9_-]/g, "_");
    const fileBaseName = `Rekap_Presensi_${safeClassName}_${attendance_date || "date"}`;

    // ==========================================
    // FORMAT EXCEL (.xlsx) VIA EXCELJS
    // ==========================================
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "EduRafli";
    workbook.lastModifiedBy = "EduRafli Administrator";
    workbook.created = new Date();
    workbook.modified = new Date();

    const sheet = workbook.addWorksheet("Rekap Presensi", {
      views: [{ showGridLines: true }],
      pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });

    // Setup Columns
    sheet.columns = [
      { key: "no", width: 6 },
      { key: "nis", width: 16 },
      { key: "name", width: 30 },
      { key: "email", width: 28 },
      { key: "gender", width: 16 },
      { key: "classMajor", width: 16 },
      { key: "status", width: 20 },
      { key: "notes", width: 28 },
      { key: "rekap", width: 26 },
      { key: "percentage", width: 14 },
    ];

    // ROW 1 & 2: Header Title Banner (Merged A1:J2)
    sheet.mergeCells("A1:J2");
    const bannerCell = sheet.getCell("A1");
    bannerCell.value = "EDURAFLI - LAPORAN REKAPITULASI PRESENSI SISWA";
    bannerCell.font = { name: "Segoe UI", size: 15, bold: true, color: { argb: "FFFFFFFF" } };
    bannerCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E3A8A" }, // EduRafli Navy
    };
    bannerCell.alignment = { horizontal: "center", vertical: "middle" };

    // ROW 3: Subtitle / Metadata Bar (Merged A3:J3)
    sheet.mergeCells("A3:J3");
    const subCell = sheet.getCell("A3");
    subCell.value = `KELAS: ${className.toUpperCase()}   |   TANGGAL PRESENSI: ${formattedDate.toUpperCase()} (${attendance_date})   |   WAKTU UNDUH: ${nowStr} WIB`;
    subCell.font = { name: "Segoe UI", size: 9.5, bold: true, color: { argb: "FF1E40AF" } };
    subCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFEFF6FF" }, // Sky light
    };
    subCell.alignment = { horizontal: "center", vertical: "middle" };
    subCell.border = {
      bottom: { style: "medium", color: { argb: "FF93C5FD" } },
    };

    // ROW 4: Spacer
    sheet.getRow(4).height = 10;

    // ROW 5 & 6: Summary KPI Cards
    // B5: TOTAL SISWA
    sheet.getCell("B5").value = "TOTAL SISWA";
    sheet.getCell("B5").font = { name: "Segoe UI", size: 8.5, bold: true, color: { argb: "FF64748B" } };
    sheet.getCell("B5").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("B5").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
    sheet.getCell("B6").value = `${summary.total} Siswa`;
    sheet.getCell("B6").font = { name: "Segoe UI", size: 12, bold: true, color: { argb: "FF0F172A" } };
    sheet.getCell("B6").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("B6").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };

    // C5: HADIR (H)
    sheet.getCell("C5").value = "HADIR (H)";
    sheet.getCell("C5").font = { name: "Segoe UI", size: 8.5, bold: true, color: { argb: "FF166534" } };
    sheet.getCell("C5").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("C5").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDCFCE7" } };
    sheet.getCell("C6").value = `${summary.hadir} Siswa`;
    sheet.getCell("C6").font = { name: "Segoe UI", size: 12, bold: true, color: { argb: "FF15803D" } };
    sheet.getCell("C6").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("C6").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0FDF4" } };

    // D5: IZIN (I)
    sheet.getCell("D5").value = "IZIN (I)";
    sheet.getCell("D5").font = { name: "Segoe UI", size: 8.5, bold: true, color: { argb: "FF1E40AF" } };
    sheet.getCell("D5").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("D5").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDBEAFE" } };
    sheet.getCell("D6").value = `${summary.izin} Siswa`;
    sheet.getCell("D6").font = { name: "Segoe UI", size: 12, bold: true, color: { argb: "FF1D4ED8" } };
    sheet.getCell("D6").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("D6").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFF6FF" } };

    // E5: SAKIT (S)
    sheet.getCell("E5").value = "SAKIT (S)";
    sheet.getCell("E5").font = { name: "Segoe UI", size: 8.5, bold: true, color: { argb: "FF92400E" } };
    sheet.getCell("E5").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("E5").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
    sheet.getCell("E6").value = `${summary.sakit} Siswa`;
    sheet.getCell("E6").font = { name: "Segoe UI", size: 12, bold: true, color: { argb: "FFB45309" } };
    sheet.getCell("E6").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("E6").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFBEB" } };

    // F5: ALFA (A)
    sheet.getCell("F5").value = "ALFA (A)";
    sheet.getCell("F5").font = { name: "Segoe UI", size: 8.5, bold: true, color: { argb: "FF991B1B" } };
    sheet.getCell("F5").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("F5").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEE2E2" } };
    sheet.getCell("F6").value = `${summary.alfa} Siswa`;
    sheet.getCell("F6").font = { name: "Segoe UI", size: 12, bold: true, color: { argb: "FFDC2626" } };
    sheet.getCell("F6").alignment = { horizontal: "center", vertical: "middle" };
    sheet.getCell("F6").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF2F2" } };

    // G5:I5 (Merged): PERSENTASE
    sheet.mergeCells("G5:I5");
    sheet.mergeCells("G6:I6");
    const kpiTitle = sheet.getCell("G5");
    kpiTitle.value = "TINGKAT KEHADIRAN KELAS";
    kpiTitle.font = { name: "Segoe UI", size: 8.5, bold: true, color: { argb: "FFFFFFFF" } };
    kpiTitle.alignment = { horizontal: "center", vertical: "middle" };
    kpiTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };

    const kpiVal = sheet.getCell("G6");
    kpiVal.value = `${summary.percentage}% KEHADIRAN`;
    kpiVal.font = { name: "Segoe UI", size: 13, bold: true, color: { argb: "FF1E3A8A" } };
    kpiVal.alignment = { horizontal: "center", vertical: "middle" };
    kpiVal.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFF6FF" } };

    // Add borders to KPI cards
    ["B5", "B6", "C5", "C6", "D5", "D6", "E5", "E6", "F5", "F6", "G5", "G6", "H5", "H6", "I5", "I6"].forEach((pos) => {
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
    headerRow.height = 28;
    const headerValues = [
      "NO",
      "NIS",
      "NAMA LENGKAP SISWA",
      "EMAIL",
      "JENIS KELAMIN",
      "KELAS",
      `PRESENSI (${attendance_date})`,
      "KETERANGAN / CATATAN",
      "REKAP KUMULATIF",
      "PERSENTASE",
    ];

    headerValues.forEach((val, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = val;
      cell.font = { name: "Segoe UI", size: 9.5, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1E293B" }, // Slate 900
      };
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
      const statusUpper = (s.status || "HADIR").toUpperCase();

      // Determine Status Badge Colors
      let statusBg = "FFDCFCE7";
      let statusText = "FF15803D";
      if (statusUpper === "IZIN") {
        statusBg = "FFDBEAFE";
        statusText = "FF1E40AF";
      } else if (statusUpper === "SAKIT") {
        statusBg = "FFFEF3C7";
        statusText = "FFB45309";
      } else if (statusUpper === "ALFA") {
        statusBg = "FFFEE2E2";
        statusText = "FFB91C1C";
      }

      // Populate Cells
      // Col 1: NO
      const cellNo = row.getCell(1);
      cellNo.value = idx + 1;
      cellNo.alignment = { horizontal: "center", vertical: "middle" };
      cellNo.font = { name: "Segoe UI", size: 9.5, color: { argb: "FF64748B" } };
      cellNo.fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 2: NIS (as text)
      const cellNis = row.getCell(2);
      cellNis.value = s.nis || "-";
      cellNis.alignment = { horizontal: "center", vertical: "middle" };
      cellNis.font = { name: "Segoe UI", size: 9.5, bold: true, color: { argb: "FF1E40AF" } };
      cellNis.fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 3: NAMA
      const cellName = row.getCell(3);
      cellName.value = s.name || "-";
      cellName.alignment = { horizontal: "left", vertical: "middle" };
      cellName.font = { name: "Segoe UI", size: 10, bold: true, color: { argb: "FF0F172A" } };
      cellName.fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 4: EMAIL
      const cellEmail = row.getCell(4);
      cellEmail.value = s.email || "-";
      cellEmail.alignment = { horizontal: "left", vertical: "middle" };
      cellEmail.font = { name: "Segoe UI", size: 9.5, color: { argb: "FF475569" } };
      cellEmail.fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 5: GENDER
      const cellGender = row.getCell(5);
      cellGender.value = s.gender || "-";
      cellGender.alignment = { horizontal: "center", vertical: "middle" };
      cellGender.font = { name: "Segoe UI", size: 9.5, color: { argb: "FF475569" } };
      cellGender.fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 6: KELAS
      const cellClass = row.getCell(6);
      cellClass.value = s.classMajor || className;
      cellClass.alignment = { horizontal: "center", vertical: "middle" };
      cellClass.font = { name: "Segoe UI", size: 9.5, color: { argb: "FF334155" } };
      cellClass.fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 7: STATUS PRESENSI (Highlighted Badge)
      const cellStatus = row.getCell(7);
      cellStatus.value = statusUpper;
      cellStatus.alignment = { horizontal: "center", vertical: "middle" };
      cellStatus.font = { name: "Segoe UI", size: 10, bold: true, color: { argb: statusText } };
      cellStatus.fill = { type: "pattern", pattern: "solid", fgColor: { argb: statusBg } };

      // Col 8: KETERANGAN
      const cellNotes = row.getCell(8);
      cellNotes.value = s.notes || "-";
      cellNotes.alignment = { horizontal: "left", vertical: "middle" };
      cellNotes.font = { name: "Segoe UI", size: 9, italic: true, color: { argb: "FF475569" } };
      cellNotes.fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 9: REKAP KUMULATIF
      const cellRekap = row.getCell(9);
      cellRekap.value = s.rekap || "-";
      cellRekap.alignment = { horizontal: "center", vertical: "middle" };
      cellRekap.font = { name: "Segoe UI", size: 9.5, color: { argb: "FF334155" } };
      cellRekap.fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Col 10: PERSENTASE
      const cellPct = row.getCell(10);
      const pctVal = s.percentage ?? 100;
      cellPct.value = `${pctVal}%`;
      cellPct.alignment = { horizontal: "center", vertical: "middle" };
      cellPct.font = {
        name: "Segoe UI",
        size: 9.5,
        bold: true,
        color: { argb: pctVal >= 85 ? "FF166534" : pctVal >= 70 ? "FFB45309" : "FFDC2626" },
      };
      cellPct.fill = { type: "pattern", pattern: "solid", fgColor: { argb: baseRowBg } };

      // Apply thin borders
      for (let c = 1; c <= 10; c++) {
        row.getCell(c).border = {
          top: { style: "thin", color: { argb: "FFE2E8F0" } },
          left: { style: "thin", color: { argb: "FFE2E8F0" } },
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };
      }
    });

    // FOOTER ROW
    const lastDataRow = 8 + students.length;
    const footerRowNum = lastDataRow + 2;
    sheet.mergeCells(`A${footerRowNum}:J${footerRowNum}`);
    const footerCell = sheet.getCell(`A${footerRowNum}`);
    footerCell.value = `Laporan resmi digenerate otomatis oleh EduRafli pada ${nowStr} WIB. Keabsahan data terdaftar pada basis data sistem.`;
    footerCell.font = { name: "Segoe UI", size: 8.5, italic: true, color: { argb: "FF94A3B8" } };
    footerCell.alignment = { horizontal: "center", vertical: "middle" };

    const buffer = await workbook.xlsx.writeBuffer();

    const headers = new Headers();
    headers.set("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    headers.set("Content-Disposition", `attachment; filename="${fileBaseName}.xlsx"`);

    return new NextResponse(buffer, {
      status: 200,
      headers,
    });
  } catch (err: any) {
    console.error("Export attendance error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Gagal mengexport file presensi" },
      { status: 500 }
    );
  }
}
