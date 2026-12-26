import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, PenLine } from 'lucide-react';
import AiPromptPanel from './components/AiPromptPanel.jsx';
import DocumentPreview from './components/DocumentPreview.jsx';
import ExportToolbar from './components/ExportToolbar.jsx';
import Header from './components/Header.jsx';
import HistoryDrawer from './components/HistoryDrawer.jsx';
import InvoiceEditor from './components/InvoiceEditor.jsx';
import ToastContainer from './components/Toast.jsx';
import { calculateTotals } from './utils/calculations.js';
import {
  QUICK_PROMPTS,
  applyApiPayloadToDocument,
  createBlankDocument,
  createInitialDocument,
  formatDocNumber,
  getNextSequenceNumber,
} from './utils/defaults.js';
import {
  buildWhatsAppMessage,
  exportToCSV,
  exportToExcel,
  exportToPDF,
} from './utils/exporters.js';
import { getLocalTodayISO } from './utils/formatters.js';
import {
  clearAllHistory,
  loadHistory,
  loadSenderProfile,
  loadThemePreference,
  removeHistoryEntry,
  saveSenderProfile,
  saveThemePreference,
  upsertHistoryEntry,
} from './utils/storage.js';

export default function App() {
  const [theme, setTheme] = useState(() => loadThemePreference());
  const [history, setHistory] = useState(() => loadHistory());
  const [sender, setSender] = useState(() => loadSenderProfile());
  const [doc, setDoc] = useState(() =>
    createInitialDocument(loadSenderProfile(), loadHistory())
  );
  const [prompt, setPrompt] = useState(QUICK_PROMPTS[0].prompt);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiStatus, setAiStatus] = useState({ source: null, message: '', canUseDemoFallback: false });
  const [mobileTab, setMobileTab] = useState('editor');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const toastTimersRef = useRef({});

  // Sinkronisasi kelas dark pada <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  // Bersihkan timer toast saat unmount
  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const dismissToast = useCallback((id) => {
    if (toastTimersRef.current[id]) {
      clearTimeout(toastTimersRef.current[id]);
      delete toastTimersRef.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    ({ type = 'info', title = '', message = '', duration = 4500, action = null }) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message, action }]);
      if (duration > 0) {
        toastTimersRef.current[id] = setTimeout(() => dismissToast(id), duration);
      }
    },
    [dismissToast]
  );

  const totals = useMemo(() => calculateTotals(doc), [doc]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleSenderChange = (nextSender) => {
    setSender(nextSender);
    saveSenderProfile(nextSender);
    setDoc((prev) => ({ ...prev, sender: nextSender }));
  };

  const handleRegenerateNumber = (nextDocType = doc.docType) => {
    const dateBase = doc.date || getLocalTodayISO();
    const seq = getNextSequenceNumber(nextDocType, dateBase, history);
    const nextNumber = formatDocNumber(nextDocType, dateBase, seq);
    setDoc((prev) => ({
      ...prev,
      docType: nextDocType,
      invoiceNumber: nextNumber,
      dueDate:
        nextDocType === 'KWITANSI'
          ? prev.date || dateBase
          : prev.dueDate && prev.dueDate >= (prev.date || dateBase)
            ? prev.dueDate
            : dateBase,
    }));
  };

  const handleNewDocument = () => {
    const blank = createBlankDocument(doc.docType, sender, history);
    setDoc(blank);
    setAiStatus({ source: null, message: '', canUseDemoFallback: false });
    setMobileTab('editor');
    notify({
      type: 'info',
      title: 'Dokumen baru siap',
      message: `${blank.docType} #${blank.invoiceNumber} dibuat.`,
    });
  };

  const handleSaveHistory = useCallback(
    (docToSave = doc, { silent = false } = {}) => {
      const { list, saved } = upsertHistoryEntry({ ...docToSave, sender }, history);
      setHistory(list);
      if (!saved) {
        notify({
          type: 'warning',
          title: 'Penyimpanan lokal penuh',
          message: 'Tidak dapat menyimpan ke localStorage. Hapus sebagian riwayat lama.',
        });
        return;
      }
      if (!silent) {
        notify({
          type: 'success',
          title: 'Tersimpan ke riwayat lokal',
          message: `${docToSave.docType} ${docToSave.invoiceNumber} siap dimuat kembali kapan saja.`,
        });
      }
    },
    [doc, history, notify, sender]
  );

  const handleLoadHistory = (entry) => {
    const restoredSender = entry.sender ? { ...sender, ...entry.sender } : sender;
    setDoc({
      ...entry,
      sender: restoredSender,
    });
    notify({
      type: 'info',
      title: 'Dokumen dimuat',
      message: `${entry.docType} ${entry.invoiceNumber} berhasil dimuat ke editor.`,
    });
  };

  const handleDeleteHistory = (id) => {
    const { list } = removeHistoryEntry(id, history);
    setHistory(list);
    notify({
      type: 'info',
      title: 'Riwayat dihapus',
      message: 'Dokumen telah dihapus dari penyimpanan lokal.',
      duration: 3000,
    });
  };

  const handleClearHistory = () => {
    clearAllHistory();
    setHistory([]);
    notify({
      type: 'info',
      title: 'Semua riwayat dihapus',
      message: 'Penyimpanan riwayat lokal telah dibersihkan.',
      duration: 3000,
    });
  };

  const handleGenerateAI = async (rawPrompt, options = {}) => {
    const cleanPrompt = String(rawPrompt || '').trim();
    if (cleanPrompt.length < 3) {
      notify({
        type: 'warning',
        title: 'Deskripsi masih kosong',
        message: 'Tuliskan detail invoice atau kwitansi, atau klik salah satu contoh cepat.',
      });
      return;
    }

    setIsGenerating(true);
    setAiStatus({ source: null, message: '', canUseDemoFallback: false });

    try {
      const today = getLocalTodayISO();
      const guessedType = /\b(kwitansi|kuitansi|tanda terima|pelunasan|sudah dibayar)\b/i.test(
        cleanPrompt
      )
        ? 'KWITANSI'
        : 'INVOICE';
      const nextSeq = getNextSequenceNumber(guessedType, today, history);

      const response = await fetch('/api/generate-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: cleanPrompt,
          clientDate: today,
          nextSeq,
          useDemo: Boolean(options.useDemo),
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.success || !payload?.data) {
        const message =
          payload?.error ||
          `Endpoint /api/generate-invoice gagal diakses (HTTP ${response.status}). Pastikan server berjalan dengan benar.`;
        setAiStatus({
          source: 'error',
          message,
          canUseDemoFallback: Boolean(payload?.canUseDemoFallback),
        });
        notify({
          type: 'error',
          title: 'Gagal membuat dokumen',
          message,
          duration: 6500,
          action: payload?.canUseDemoFallback
            ? {
                label: 'Coba Mode Demo',
                onClick: () => handleGenerateAI(cleanPrompt, { useDemo: true }),
              }
            : null,
        });
        return;
      }

      const source = payload.isDemo ? 'demo' : 'gemini';
      const updatedDoc = applyApiPayloadToDocument(
        payload.data,
        { ...doc, sender },
        source
      );
      setDoc(updatedDoc);

      // Simpan otomatis hasil AI ke riwayat lokal
      const { list } = upsertHistoryEntry(updatedDoc, history);
      setHistory(list);

      if (payload.isDemo) {
        setAiStatus({
          source: 'demo',
          message:
            payload.warning ||
            'Mode Demo aktif karena GEMINI_API_KEY belum tersedia di server.',
          canUseDemoFallback: false,
        });
        notify({
          type: 'warning',
          title: 'Berhasil diparsing (Mode Demo)',
          message:
            'GEMINI_API_KEY belum diatur. Hasil menggunakan parser lokal sederhana—silakan cek kembali detailnya.',
          duration: 6000,
        });
      } else {
        setAiStatus({
          source: 'gemini',
          message: '',
          canUseDemoFallback: false,
        });
        notify({
          type: 'success',
          title: 'Berhasil dibuat dengan Gemini AI',
          message: `${updatedDoc.docType} ${updatedDoc.invoiceNumber} telah diisi otomatis dan tersimpan di riwayat.`,
        });
      }
    } catch {
      const message =
        'Tidak dapat terhubung ke /api/generate-invoice. Periksa koneksi jaringan atau server lokal Anda.';
      setAiStatus({ source: 'error', message, canUseDemoFallback: false });
      notify({
        type: 'error',
        title: 'Koneksi API gagal',
        message,
        duration: 6000,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportPDF = () => {
    try {
      const filename = exportToPDF({ ...doc, sender }, totals);
      notify({
        type: 'success',
        title: 'PDF berhasil diunduh',
        message: filename,
      });
    } catch {
      notify({
        type: 'error',
        title: 'Gagal mengekspor PDF',
        message: 'Terjadi kendala saat membuat file PDF di browser.',
      });
    }
  };

  const handleExportExcel = () => {
    try {
      const filename = exportToExcel({ ...doc, sender }, totals);
      notify({
        type: 'success',
        title: 'Excel (.xlsx) berhasil diunduh',
        message: filename,
      });
    } catch {
      notify({
        type: 'error',
        title: 'Gagal mengekspor Excel',
        message: 'Terjadi kendala saat membuat file .xlsx di browser.',
      });
    }
  };

  const handleExportCSV = () => {
    try {
      const filename = exportToCSV({ ...doc, sender }, totals);
      notify({
        type: 'success',
        title: 'CSV berhasil diunduh',
        message: filename,
      });
    } catch {
      notify({
        type: 'error',
        title: 'Gagal mengekspor CSV',
        message: 'Terjadi kendala saat membuat file CSV di browser.',
      });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyWhatsApp = async () => {
    const message = buildWhatsAppMessage({ ...doc, sender }, totals);
    try {
      await navigator.clipboard.writeText(message);
      notify({
        type: 'success',
        title: 'Pesan WhatsApp disalin',
        message: 'Tempel langsung ke WhatsApp atau email klien Anda.',
      });
    } catch {
      notify({
        type: 'warning',
        title: 'Gagal menyalin otomatis',
        message: 'Browser membatasi akses clipboard. Gunakan Export PDF untuk berbagi.',
      });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header
        theme={theme}
        onToggleTheme={handleToggleTheme}
        historyCount={history.length}
        onOpenHistory={() => setHistoryOpen(true)}
        onNewDocument={handleNewDocument}
      />

      {/* Mobile Tab Switch */}
      <div className="no-print sticky top-16 z-20 border-b border-slate-200/80 bg-white/95 px-4 py-2.5 backdrop-blur-md lg:hidden dark:border-slate-800/80 dark:bg-slate-950/95">
        <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setMobileTab('editor')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              mobileTab === 'editor'
                ? 'bg-white text-indigo-700 shadow-xs dark:bg-indigo-600 dark:text-white'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <PenLine className="h-3.5 w-3.5" />
            Editor
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              mobileTab === 'preview'
                ? 'bg-white text-indigo-700 shadow-xs dark:bg-indigo-600 dark:text-white'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Preview
          </button>
        </div>
      </div>

      {/* Main 2-column Workspace */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5 sm:px-6 lg:py-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(410px,44%)_1fr] xl:grid-cols-[500px_1fr]">
          {/* Left Column: AI Prompt + Manual Form Editor */}
          <div
            className={`no-print space-y-4 ${mobileTab === 'preview' ? 'hidden lg:block' : 'block'}`}
          >
            <AiPromptPanel
              prompt={prompt}
              onPromptChange={setPrompt}
              onGenerate={handleGenerateAI}
              isGenerating={isGenerating}
              aiStatus={aiStatus}
            />

            <InvoiceEditor
              doc={{ ...doc, sender }}
              totals={totals}
              onChange={setDoc}
              onSenderChange={handleSenderChange}
              onRegenerateNumber={handleRegenerateNumber}
              onNotify={notify}
            />
          </div>

          {/* Right Column: Export Toolbar + Live A4 Document Preview */}
          <div
            className={`print-only-container flex flex-col gap-4 lg:sticky lg:top-[88px] lg:self-start ${
              mobileTab === 'editor' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <ExportToolbar
              onExportPDF={handleExportPDF}
              onExportExcel={handleExportExcel}
              onExportCSV={handleExportCSV}
              onPrint={handlePrint}
              onSaveHistory={() => handleSaveHistory(doc)}
              onCopyWhatsApp={handleCopyWhatsApp}
            />

            <div className="print-only-container rounded-2xl border border-slate-200/80 bg-slate-200/65 p-3 sm:p-6 dark:border-slate-800/80 dark:bg-slate-900/60">
              <DocumentPreview doc={{ ...doc, sender }} totals={totals} />
            </div>
          </div>
        </div>
      </main>

      <HistoryDrawer
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        history={history}
        activeDocId={doc.id}
        onLoad={handleLoadHistory}
        onDelete={handleDeleteHistory}
        onClearAll={handleClearHistory}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
