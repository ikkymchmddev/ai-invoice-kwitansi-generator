import React from 'react';
import {
  BookmarkPlus,
  Copy,
  FileDown,
  FileSpreadsheet,
  FileType2,
  Printer,
} from 'lucide-react';

export default function ExportToolbar({
  onExportPDF,
  onExportExcel,
  onExportCSV,
  onPrint,
  onSaveHistory,
  onCopyWhatsApp,
}) {
  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-3 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onExportPDF}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          <FileDown className="h-3.5 w-3.5" />
          Export PDF
        </button>

        <button
          type="button"
          onClick={onExportExcel}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          Excel
        </button>

        <button
          type="button"
          onClick={onExportCSV}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <FileType2 className="h-3.5 w-3.5" />
          CSV
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          title="Cetak langsung (A4)"
        >
          <Printer className="h-3.5 w-3.5" />
          Cetak
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onCopyWhatsApp}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          title="Salin ringkasan untuk WhatsApp / Email"
        >
          <Copy className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Salin WA</span>
        </button>

        <button
          type="button"
          onClick={onSaveHistory}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
        >
          <BookmarkPlus className="h-3.5 w-3.5" />
          Simpan
        </button>
      </div>
    </div>
  );
}
