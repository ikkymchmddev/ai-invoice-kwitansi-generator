import React, { useMemo, useState } from 'react';
import { Clock, FileText, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { calculateTotals } from '../utils/calculations.js';
import { formatDateID, formatRupiah } from '../utils/formatters.js';

export default function HistoryDrawer({
  isOpen,
  onClose,
  history,
  activeDocId,
  onLoad,
  onDelete,
  onClearAll,
}) {
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return history;
    return history.filter((item) => {
      return (
        String(item.invoiceNumber || '').toLowerCase().includes(q) ||
        String(item.clientName || '').toLowerCase().includes(q) ||
        String(item.docType || '').toLowerCase().includes(q)
      );
    });
  }, [history, query]);

  if (!isOpen) return null;

  return (
    <div className="no-print fixed inset-0 z-40 flex justify-end">
      <div
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px] transition-opacity"
        onClick={() => {
          setConfirmClear(false);
          onClose();
        }}
      />

      <aside
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        aria-label="Riwayat dokumen lokal"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Riwayat Lokal</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tersimpan di browser ({history.length} dokumen)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmClear(false);
              onClose();
            }}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Tutup riwayat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search */}
        {history.length > 0 && (
          <div className="border-b border-slate-100 px-5 py-3 dark:border-slate-800/80">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nomor, nama klien, atau tipe..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {history.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                <FileText className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Belum ada riwayat tersimpan
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Setiap dokumen yang Anda buat dengan AI atau klik tombol <strong>Simpan</strong> akan muncul di sini.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Tidak ditemukan dokumen yang cocok dengan &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((item) => {
                const totals = calculateTotals(item);
                const isActive = item.id === activeDocId;
                const isKwitansi = item.docType === 'KWITANSI';
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 transition ${
                      isActive
                        ? 'border-indigo-400 bg-indigo-50/50 dark:border-indigo-600/80 dark:bg-indigo-950/30'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${
                              isKwitansi
                                ? 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                                : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                            }`}
                          >
                            {item.docType}
                          </span>
                          <span className="truncate font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {item.invoiceNumber}
                          </span>
                          {item.source === 'gemini' && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                              AI
                            </span>
                          )}
                          {item.source === 'demo' && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                              Demo
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 truncate text-sm font-bold text-slate-900 dark:text-white">
                          {item.clientName || 'Tanpa Nama Klien'}
                        </p>
                      </div>
                      <p className="shrink-0 text-right text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                        {formatRupiah(totals.grandTotal)}
                      </p>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800/80">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatDateID(item.date, 'short')} • {item.items?.length || 0} item
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onLoad(item);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-indigo-600 dark:bg-slate-800 dark:hover:bg-indigo-500"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Muat
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item.id)}
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                          title="Hapus dari riwayat"
                          aria-label={`Hapus ${item.invoiceNumber}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer clear all */}
        {history.length > 0 && (
          <div className="border-t border-slate-200 px-5 py-3 dark:border-slate-800">
            {confirmClear ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  Hapus semua {history.length} riwayat?
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Ya, Hapus
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Semua Riwayat
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
