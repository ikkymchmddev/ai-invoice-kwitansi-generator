import React, { useRef, useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Plus,
  RefreshCw,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { createItemId } from '../utils/defaults.js';
import { formatRupiah } from '../utils/formatters.js';

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400';

const LABEL_CLASS =
  'mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400';

export default function InvoiceEditor({
  doc,
  totals,
  onChange,
  onSenderChange,
  onRegenerateNumber,
  onNotify,
}) {
  const [senderOpen, setSenderOpen] = useState(false);
  const logoInputRef = useRef(null);

  const isKwitansi = doc.docType === 'KWITANSI';
  const sender = doc.sender || {};

  const updateField = (field, value) => {
    onChange({ ...doc, [field]: value });
  };

  const handleDocTypeSwitch = (nextType) => {
    if (nextType === doc.docType) return;
    onRegenerateNumber(nextType);
  };

  const handleItemChange = (id, field, value) => {
    const nextItems = (doc.items || []).map((item) => {
      if (item.id !== id) return item;
      if (field === 'name') return { ...item, name: value };
      const numeric = value === '' ? '' : Math.max(0, Number(value) || 0);
      return { ...item, [field]: numeric };
    });
    updateField('items', nextItems);
  };

  const handleAddItem = () => {
    updateField('items', [
      ...(doc.items || []),
      { id: createItemId(), name: '', qty: 1, unitPrice: 0 },
    ]);
  };

  const handleRemoveItem = (id) => {
    if ((doc.items || []).length <= 1) {
      updateField('items', [{ id: createItemId(), name: '', qty: 1, unitPrice: 0 }]);
      return;
    }
    updateField(
      'items',
      doc.items.filter((item) => item.id !== id)
    );
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      onNotify?.({
        type: 'warning',
        title: 'Format logo tidak didukung',
        message: 'Gunakan gambar PNG, JPG, atau WebP.',
      });
      e.target.value = '';
      return;
    }
    if (file.size > 400 * 1024) {
      onNotify?.({
        type: 'warning',
        title: 'Ukuran file terlalu besar',
        message: 'Pilih logo berukuran maksimal 400 KB agar penyimpanan lokal tetap ringan.',
      });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSenderChange({ ...sender, logoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Tipe & Metadata Dokumen */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Detail Dokumen
          </h2>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-950">
            {['INVOICE', 'KWITANSI'].map((type) => {
              const active = doc.docType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleDocTypeSwitch(type)}
                  className={`rounded-[10px] px-3.5 py-1.5 text-xs font-bold tracking-wide transition ${
                    active
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-indigo-600 dark:text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS} htmlFor="invoiceNumber">
              Nomor Dokumen
            </label>
            <div className="flex gap-1.5">
              <input
                id="invoiceNumber"
                type="text"
                value={doc.invoiceNumber}
                onChange={(e) => updateField('invoiceNumber', e.target.value)}
                placeholder="INV/2026/12/001"
                className={`${INPUT_CLASS} font-mono text-xs`}
              />
              <button
                type="button"
                onClick={() => onRegenerateNumber(doc.docType)}
                className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-950"
                title="Generate nomor otomatis berikutnya"
                aria-label="Generate nomor otomatis"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="paymentMethod">
              Metode Pembayaran
            </label>
            <input
              id="paymentMethod"
              type="text"
              value={doc.paymentMethod}
              onChange={(e) => updateField('paymentMethod', e.target.value)}
              placeholder="Transfer BCA, QRIS, Tunai"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="docDate">
              Tanggal Terbit
            </label>
            <input
              id="docDate"
              type="date"
              value={doc.date}
              onChange={(e) => updateField('date', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          {!isKwitansi && (
            <div>
              <label className={LABEL_CLASS} htmlFor="dueDate">
                Jatuh Tempo
              </label>
              <input
                id="dueDate"
                type="date"
                value={doc.dueDate}
                onChange={(e) => updateField('dueDate', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          )}
        </div>
      </section>

      {/* Info Pengirim / Rekening Bank (Collapsible, tersimpan otomatis di localStorage) */}
      <section className="rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setSenderOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left sm:px-5"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Info Pengirim &amp; Rekening Bank
              </h2>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {sender.businessName || 'Belum diisi'}
                {sender.bankName ? ` • ${sender.bankName} ${sender.bankAccount || ''}` : ''}
              </p>
            </div>
          </div>
          {senderOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
          )}
        </button>

        {senderOpen && (
          <div className="border-t border-slate-100 px-4 pb-5 pt-4 sm:px-5 dark:border-slate-800">
            {/* Logo upload optional */}
            <div className="mb-4 flex items-center gap-3">
              {sender.logoDataUrl ? (
                <div className="relative h-12 w-12 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700">
                  <img
                    src={sender.logoDataUrl}
                    alt="Logo usaha"
                    className="h-full w-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => onSenderChange({ ...sender, logoDataUrl: '' })}
                    className="absolute right-0.5 top-0.5 rounded-full bg-slate-900/80 p-0.5 text-white hover:bg-rose-600"
                    aria-label="Hapus logo"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-950">
                  <ImagePlus className="h-5 w-5" />
                </div>
              )}
              <div>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {sender.logoDataUrl ? 'Ganti Logo' : 'Upload Logo (Opsional)'}
                </button>
                <p className="mt-1 text-[11px] text-slate-400">
                  PNG/JPG/WebP maks. 400 KB. Tersimpan lokal di browser.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Nama Usaha / Freelancer</label>
                <input
                  type="text"
                  value={sender.businessName}
                  onChange={(e) => onSenderChange({ ...sender, businessName: e.target.value })}
                  placeholder="Contoh: Kreasi Digital Studio"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>No. WhatsApp / Telepon</label>
                <input
                  type="text"
                  value={sender.contact}
                  onChange={(e) => onSenderChange({ ...sender, contact: e.target.value })}
                  placeholder="0812-3456-7890"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Email</label>
                <input
                  type="email"
                  value={sender.email}
                  onChange={(e) => onSenderChange({ ...sender, email: e.target.value })}
                  placeholder="halo@studio.id"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Alamat</label>
                <input
                  type="text"
                  value={sender.address}
                  onChange={(e) => onSenderChange({ ...sender, address: e.target.value })}
                  placeholder="Jl. Merdeka No. 45, Bandung"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Nama Bank / E-Wallet</label>
                <input
                  type="text"
                  value={sender.bankName}
                  onChange={(e) => onSenderChange({ ...sender, bankName: e.target.value })}
                  placeholder="BCA / Mandiri / BNI"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Nomor Rekening</label>
                <input
                  type="text"
                  value={sender.bankAccount}
                  onChange={(e) => onSenderChange({ ...sender, bankAccount: e.target.value })}
                  placeholder="1234567890"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Atas Nama Rekening</label>
                <input
                  type="text"
                  value={sender.bankHolder}
                  onChange={(e) => onSenderChange({ ...sender, bankHolder: e.target.value })}
                  placeholder="Nama pemilik rekening"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Kota (Tanda Tangan)</label>
                <input
                  type="text"
                  value={sender.signCity}
                  onChange={(e) => onSenderChange({ ...sender, signCity: e.target.value })}
                  placeholder="Bandung"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Nama Penandatangan</label>
                <input
                  type="text"
                  value={sender.signName}
                  onChange={(e) => onSenderChange({ ...sender, signName: e.target.value })}
                  placeholder="Andi Pratama"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Jabatan (Opsional)</label>
                <input
                  type="text"
                  value={sender.signTitle}
                  onChange={(e) => onSenderChange({ ...sender, signTitle: e.target.value })}
                  placeholder="Founder / Freelancer"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Info Klien */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <UserRound className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {isKwitansi ? 'Diterima Dari (Klien)' : 'Info Klien'}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS} htmlFor="clientName">
              Nama Klien / Perusahaan
            </label>
            <input
              id="clientName"
              type="text"
              value={doc.clientName}
              onChange={(e) => updateField('clientName', e.target.value)}
              placeholder="Contoh: Toko Berkah"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS} htmlFor="clientContact">
              Kontak (WA / Email)
            </label>
            <input
              id="clientContact"
              type="text"
              value={doc.clientContact}
              onChange={(e) => updateField('clientContact', e.target.value)}
              placeholder="08xx-xxxx-xxxx / email"
              className={INPUT_CLASS}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS} htmlFor="clientAddress">
              Alamat Klien
            </label>
            <textarea
              id="clientAddress"
              rows={2}
              value={doc.clientAddress}
              onChange={(e) => updateField('clientAddress', e.target.value)}
              placeholder="Alamat lengkap klien (opsional)"
              className={`${INPUT_CLASS} resize-none`}
            />
          </div>
        </div>
      </section>

      {/* Rincian Item */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Rincian Item / Jasa
          </h2>
          <button
            type="button"
            onClick={handleAddItem}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-950/70 dark:text-indigo-300 dark:hover:bg-indigo-950"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Baris
          </button>
        </div>

        <div className="space-y-3">
          {(doc.items || []).map((item, idx) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Item #{idx + 1}
                  </label>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => handleItemChange(item.id, 'name', e.target.value)}
                    placeholder="Nama produk atau jasa"
                    className={INPUT_CLASS}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveItem(item.id)}
                  className="mt-5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                  title="Hapus baris item"
                  aria-label={`Hapus item ${idx + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-2.5 grid grid-cols-12 gap-2.5">
                <div className="col-span-4 sm:col-span-3">
                  <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={item.qty}
                    onChange={(e) => handleItemChange(item.id, 'qty', e.target.value)}
                    className={`${INPUT_CLASS} text-center tabular-nums`}
                  />
                </div>
                <div className="col-span-8 sm:col-span-5">
                  <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Harga Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={item.unitPrice}
                    onChange={(e) => handleItemChange(item.id, 'unitPrice', e.target.value)}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>
                <div className="col-span-12 flex items-center justify-between border-t border-slate-200/70 pt-2 sm:col-span-4 sm:flex-col sm:items-end sm:justify-end sm:border-t-0 sm:pt-0 dark:border-slate-800">
                  <span className="text-[11px] font-medium text-slate-500 sm:mb-1 dark:text-slate-400">
                    Jumlah
                  </span>
                  <span className="text-sm font-bold text-slate-900 tabular-nums sm:py-2 dark:text-white">
                    {formatRupiah(totals.itemTotals[idx] ?? 0)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Diskon, PPN, DP & Ringkasan */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
          Diskon, Pajak (PPN) &amp; Uang Muka (DP)
        </h2>

        <div className="space-y-3.5">
          {/* Diskon */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-5">
              <label className={LABEL_CLASS}>Diskon</label>
              <select
                value={doc.discountType}
                onChange={(e) =>
                  onChange({
                    ...doc,
                    discountType: e.target.value,
                    discountValue: e.target.value === 'none' ? 0 : doc.discountValue,
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="none">Tanpa Diskon</option>
                <option value="percent">Persentase (%)</option>
                <option value="nominal">Nominal (Rp)</option>
              </select>
            </div>
            {doc.discountType !== 'none' && (
              <div className="sm:col-span-7">
                <label className={LABEL_CLASS}>
                  {doc.discountType === 'percent' ? 'Nilai Diskon (%)' : 'Nilai Diskon (Rp)'}
                </label>
                <input
                  type="number"
                  min="0"
                  max={doc.discountType === 'percent' ? 100 : undefined}
                  step={doc.discountType === 'percent' ? 'any' : '1000'}
                  value={doc.discountValue}
                  onChange={(e) =>
                    updateField('discountValue', Math.max(0, Number(e.target.value) || 0))
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
            )}
          </div>

          {/* PPN */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={Boolean(doc.taxEnabled)}
                onChange={(e) => updateField('taxEnabled', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Aktifkan Pajak (PPN)
              </span>
            </label>
            {doc.taxEnabled && (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  value={doc.taxRate}
                  onChange={(e) =>
                    updateField('taxRate', Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                  }
                  className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-center text-sm font-semibold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  aria-label="Tarif PPN persen"
                />
                <span className="text-xs font-semibold text-slate-500">%</span>
              </div>
            )}
          </div>

          {/* DP / Uang Muka */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-5">
              <label className={LABEL_CLASS}>
                {isKwitansi ? 'Skema Pembayaran' : 'Uang Muka / DP'}
              </label>
              <select
                value={doc.dpType}
                onChange={(e) =>
                  onChange({
                    ...doc,
                    dpType: e.target.value,
                    dpValue: e.target.value === 'none' ? 0 : doc.dpValue,
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="none">
                  {isKwitansi ? 'Bayar Penuh (Lunas)' : 'Tanpa DP'}
                </option>
                <option value="percent">DP Persentase (%)</option>
                <option value="amount">DP Nominal (Rp)</option>
              </select>
            </div>
            {doc.dpType !== 'none' && (
              <div className="sm:col-span-7">
                <label className={LABEL_CLASS}>
                  {doc.dpType === 'percent' ? 'Persentase DP (%)' : 'Nominal DP (Rp)'}
                </label>
                <input
                  type="number"
                  min="0"
                  max={doc.dpType === 'percent' ? 100 : undefined}
                  step={doc.dpType === 'percent' ? 'any' : '10000'}
                  value={doc.dpValue}
                  onChange={(e) =>
                    updateField('dpValue', Math.max(0, Number(e.target.value) || 0))
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </div>
            )}
          </div>

          {/* Mark paid override for Invoice */}
          {!isKwitansi && (
            <label className="flex cursor-pointer items-center gap-2.5 px-1 pt-0.5">
              <input
                type="checkbox"
                checked={Boolean(doc.markPaid)}
                onChange={(e) => updateField('markPaid', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Tandai invoice ini sebagai <strong>LUNAS</strong>
              </span>
            </label>
          )}
        </div>

        {/* Mini real-time summary */}
        <div className="mt-4 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/70">
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Subtotal</span>
            <span className="font-semibold tabular-nums">{formatRupiah(totals.subtotal)}</span>
          </div>
          {totals.discountAmount > 0 && (
            <div className="flex justify-between text-rose-600 dark:text-rose-400">
              <span>
                Diskon {totals.discountType === 'percent' ? `(${totals.discountValue}%)` : ''}
              </span>
              <span className="font-semibold tabular-nums">
                -{formatRupiah(totals.discountAmount)}
              </span>
            </div>
          )}
          {totals.taxEnabled && (
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>PPN ({totals.taxRate}%)</span>
              <span className="font-semibold tabular-nums">{formatRupiah(totals.taxAmount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900 dark:border-slate-800 dark:text-white">
            <span>Total Akhir</span>
            <span className="tabular-nums">{formatRupiah(totals.grandTotal)}</span>
          </div>
          {totals.dpAmount > 0 && (
            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
              <span>DP ({totals.effectiveDpPercent}%)</span>
              <span className="font-semibold tabular-nums">
                {isKwitansi ? formatRupiah(totals.paidAmountForReceipt) : `-${formatRupiah(totals.dpAmount)}`}
              </span>
            </div>
          )}
          <div className="flex justify-between text-xs font-bold text-indigo-700 dark:text-indigo-400">
            <span>{totals.status === 'PAID' ? 'Status' : 'Sisa Tagihan'}</span>
            <span className="tabular-nums">
              {totals.status === 'PAID' ? 'LUNAS' : formatRupiah(totals.remainingDue)}
            </span>
          </div>
        </div>
      </section>

      {/* Catatan / Syarat Pembayaran */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <label className="mb-2 block text-sm font-bold text-slate-900 dark:text-white" htmlFor="notes">
          Catatan &amp; Syarat Pembayaran
        </label>
        <textarea
          id="notes"
          rows={3}
          value={doc.notes}
          onChange={(e) => updateField('notes', e.target.value)}
          placeholder="Contoh: Pembayaran dilakukan maksimal pada tanggal jatuh tempo."
          className={`${INPUT_CLASS} resize-none`}
        />
      </section>
    </div>
  );
}
