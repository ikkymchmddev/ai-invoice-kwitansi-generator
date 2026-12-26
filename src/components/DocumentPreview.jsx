import React from 'react';
import {
  formatDateID,
  formatNumberID,
  formatRupiah,
  getInitials,
  terbilang,
} from '../utils/formatters.js';

function StatusBadge({ status, label }) {
  const styles =
    status === 'PAID'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === 'PARTIAL'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-rose-50 text-rose-700 border-rose-200';
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${styles}`}
    >
      {label}
    </span>
  );
}

function BrandMark({ sender }) {
  if (sender?.logoDataUrl) {
    return (
      <img
        src={sender.logoDataUrl}
        alt={sender.businessName || 'Logo'}
        className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1"
      />
    );
  }
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-base font-extrabold tracking-tight text-white">
      {getInitials(sender?.businessName || 'AI')}
    </div>
  );
}

export default function DocumentPreview({ doc, totals }) {
  const sender = doc.sender || {};
  const isKwitansi = doc.docType === 'KWITANSI';
  const signCity = sender.signCity?.trim() || 'Indonesia';
  const items = doc.items || [];

  const summaryDesc = items
    .map((item) => {
      const name = item.name?.trim();
      if (!name) return '';
      return Number(item.qty) > 1 ? `${name} (${formatNumberID(item.qty)}x)` : name;
    })
    .filter(Boolean)
    .join(', ');

  return (
    <div className="a4-sheet mx-auto flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900">
      {/* Top Indigo Bar */}
      <div className="h-2 w-full bg-indigo-600" />

      <div className="flex flex-1 flex-col p-6 sm:p-10 md:p-12">
        {/* Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-3.5">
            <BrandMark sender={sender} />
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                {sender.businessName || 'Nama Usaha / Freelancer'}
              </h2>
              {sender.address && (
                <p className="mt-0.5 max-w-xs text-xs leading-relaxed text-slate-500">
                  {sender.address}
                </p>
              )}
              {(sender.contact || sender.email) && (
                <p className="mt-0.5 text-xs text-slate-500">
                  {[sender.contact, sender.email].filter(Boolean).join('  •  ')}
                </p>
              )}
            </div>
          </div>

          <div className="sm:text-right">
            <p className="text-2xl font-extrabold tracking-wider text-indigo-600 sm:text-3xl">
              {isKwitansi ? 'KWITANSI' : 'INVOICE'}
            </p>
            <p className="mt-1 font-mono text-xs font-semibold text-slate-700">
              {isKwitansi ? `No. ${doc.invoiceNumber || '-'}` : doc.invoiceNumber || '-'}
            </p>
            <div className="mt-2 sm:flex sm:justify-end">
              <StatusBadge status={totals.status} label={totals.statusLabel} />
            </div>
          </div>
        </div>

        {/* Body switches cleanly between Invoice and Kwitansi layouts */}
        {isKwitansi ? (
          <div className="mt-7 flex flex-1 flex-col">
            <div className="space-y-4 text-sm">
              {/* Telah diterima dari */}
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-[155px_1fr] sm:items-baseline sm:gap-3">
                <span className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                  Telah Diterima Dari
                </span>
                <div className="border-b border-slate-200 pb-2">
                  <p className="text-base font-bold text-slate-900">
                    {doc.clientName || 'Nama Klien'}
                  </p>
                  {(doc.clientContact || doc.clientAddress) && (
                    <p className="mt-0.5 text-xs text-slate-500">
                      {[doc.clientContact, doc.clientAddress].filter(Boolean).join(' • ')}
                    </p>
                  )}
                </div>
              </div>

              {/* Uang Sejumlah (Terbilang) */}
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-[155px_1fr] sm:items-center sm:gap-3">
                <span className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                  Uang Sejumlah
                </span>
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-sm font-bold italic text-indigo-800">
                  # {terbilang(totals.paidAmountForReceipt)} #
                </div>
              </div>

              {/* Untuk Pembayaran */}
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-[155px_1fr] sm:items-baseline sm:gap-3">
                <span className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                  Untuk Pembayaran
                </span>
                <p className="border-b border-slate-200 pb-2 text-sm leading-relaxed text-slate-800">
                  {summaryDesc || 'Pembayaran jasa / produk'}
                </p>
              </div>

              {/* Tanggal & Metode */}
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-[155px_1fr] sm:items-baseline sm:gap-3">
                <span className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                  Tanggal &amp; Metode
                </span>
                <p className="text-xs font-medium text-slate-700">
                  {formatDateID(doc.date, 'long')}
                  {doc.paymentMethod ? `  •  ${doc.paymentMethod}` : ''}
                </p>
              </div>
            </div>

            {/* Rincian Pembayaran Table */}
            <div className="mt-7 overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-slate-700 text-white">
                    <th className="w-10 px-3 py-2.5 text-center font-bold">NO</th>
                    <th className="px-3 py-2.5 font-bold">RINCIAN PEMBAYARAN</th>
                    <th className="w-16 px-3 py-2.5 text-center font-bold">QTY</th>
                    <th className="w-32 px-3 py-2.5 text-right font-bold">HARGA SATUAN</th>
                    <th className="w-32 px-3 py-2.5 text-right font-bold">JUMLAH</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map((item, idx) => (
                    <tr key={item.id} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                      <td className="px-3 py-2.5 text-center text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-800">
                        {item.name || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-slate-700 tabular-nums">
                        {formatNumberID(item.qty)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-700 tabular-nums">
                        {formatRupiah(item.unitPrice)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(totals.itemTotals[idx] ?? 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Kwitansi Nominal Box + Breakdown */}
            <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:items-start">
              <div>
                <div className="rounded-xl bg-slate-900 px-5 py-4 text-white">
                  <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                    {totals.status === 'PARTIAL' ? 'Jumlah DP Diterima' : 'Total Diterima'}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums">
                    {formatRupiah(totals.paidAmountForReceipt)}
                  </p>
                </div>
                {totals.remainingDue > 0 && (
                  <p className="mt-2 text-xs font-semibold text-amber-700">
                    Sisa pelunasan: {formatRupiah(totals.remainingDue)}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatRupiah(totals.subtotal)}</span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>
                      Diskon {totals.discountType === 'percent' ? `(${totals.discountValue}%)` : ''}
                    </span>
                    <span className="tabular-nums">-{formatRupiah(totals.discountAmount)}</span>
                  </div>
                )}
                {totals.taxEnabled && (
                  <div className="flex justify-between text-slate-600">
                    <span>PPN ({totals.taxRate}%)</span>
                    <span className="tabular-nums">{formatRupiah(totals.taxAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                  <span>Total Tagihan</span>
                  <span className="tabular-nums">{formatRupiah(totals.grandTotal)}</span>
                </div>
                {totals.status === 'PARTIAL' && (
                  <>
                    <div className="flex justify-between font-semibold text-emerald-700">
                      <span>Dibayar (DP)</span>
                      <span className="tabular-nums">
                        {formatRupiah(totals.paidAmountForReceipt)}
                      </span>
                    </div>
                    <div className="flex justify-between font-bold text-amber-700">
                      <span>Sisa Tagihan</span>
                      <span className="tabular-nums">{formatRupiah(totals.remainingDue)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-7 flex flex-1 flex-col">
            {/* Client & Meta */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-[1.2fr_1fr]">
              <div>
                <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  Ditagihkan Kepada
                </p>
                <p className="mt-1.5 text-base font-bold text-slate-900">
                  {doc.clientName || 'Nama Klien'}
                </p>
                {doc.clientContact && (
                  <p className="mt-0.5 text-xs text-slate-600">{doc.clientContact}</p>
                )}
                {doc.clientAddress && (
                  <p className="mt-0.5 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                    {doc.clientAddress}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Tanggal Terbit</span>
                    <span className="font-semibold text-slate-900">
                      {formatDateID(doc.date, 'long')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Jatuh Tempo</span>
                    <span className="font-semibold text-slate-900">
                      {formatDateID(doc.dueDate, 'long')}
                    </span>
                  </div>
                  {doc.paymentMethod && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Metode Bayar</span>
                      <span className="font-semibold text-slate-900">{doc.paymentMethod}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Item Table */}
            <div className="mt-7 overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="w-10 px-3 py-3 text-center font-bold">NO</th>
                    <th className="px-3 py-3 font-bold">DESKRIPSI ITEM / JASA</th>
                    <th className="w-16 px-3 py-3 text-center font-bold">QTY</th>
                    <th className="w-32 px-3 py-3 text-right font-bold">HARGA SATUAN</th>
                    <th className="w-32 px-3 py-3 text-right font-bold">JUMLAH</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map((item, idx) => (
                    <tr key={item.id} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                      <td className="px-3 py-3 text-center text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-800">
                        {item.name || '-'}
                      </td>
                      <td className="px-3 py-3 text-center text-slate-700 tabular-nums">
                        {formatNumberID(item.qty)}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-700 tabular-nums">
                        {formatRupiah(item.unitPrice)}
                      </td>
                      <td className="px-3 py-3 text-right font-bold text-slate-900 tabular-nums">
                        {formatRupiah(totals.itemTotals[idx] ?? 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bank Info & Summary */}
            <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-[1.1fr_1fr] sm:items-start">
              <div className="space-y-4">
                {(sender.bankName || sender.bankAccount) && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                      Informasi Pembayaran
                    </p>
                    <p className="mt-1.5 text-sm font-bold text-slate-900">
                      {sender.bankName || 'Transfer Bank'}
                    </p>
                    <p className="mt-0.5 font-mono text-base font-bold text-indigo-600">
                      {sender.bankAccount || '-'}
                    </p>
                    {sender.bankHolder && (
                      <p className="mt-0.5 text-xs text-slate-600">a.n. {sender.bankHolder}</p>
                    )}
                  </div>
                )}

                <div>
                  <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                    {totals.remainingDue > 0 ? 'Terbilang (Sisa Tagihan)' : 'Terbilang (Total)'}
                  </p>
                  <p className="mt-1 text-xs italic leading-relaxed text-slate-600">
                    # {terbilang(totals.remainingDue > 0 ? totals.remainingDue : totals.grandTotal)} #
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-medium tabular-nums">{formatRupiah(totals.subtotal)}</span>
                </div>

                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>
                      Diskon {totals.discountType === 'percent' ? `(${totals.discountValue}%)` : ''}
                    </span>
                    <span className="font-medium tabular-nums">
                      -{formatRupiah(totals.discountAmount)}
                    </span>
                  </div>
                )}

                {totals.taxEnabled && (
                  <div className="flex justify-between text-slate-600">
                    <span>PPN ({totals.taxRate}%)</span>
                    <span className="font-medium tabular-nums">{formatRupiah(totals.taxAmount)}</span>
                  </div>
                )}

                <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-slate-900">
                  <span>Total Akhir</span>
                  <span className="tabular-nums">{formatRupiah(totals.grandTotal)}</span>
                </div>

                {totals.dpAmount > 0 && (
                  <div className="flex justify-between font-medium text-emerald-700">
                    <span>
                      Uang Muka / DP{' '}
                      {totals.dpType === 'percent' ? `(${totals.effectiveDpPercent}%)` : ''}
                    </span>
                    <span className="tabular-nums">-{formatRupiah(totals.dpAmount)}</span>
                  </div>
                )}

                <div
                  className={`mt-2 flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-extrabold ${
                    totals.status === 'PAID'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-indigo-50 text-indigo-700'
                  }`}
                >
                  <span className="text-xs tracking-wide uppercase">
                    {totals.status === 'PAID' ? 'Status Tagihan' : 'Sisa Tagihan'}
                  </span>
                  <span className="tabular-nums">
                    {totals.status === 'PAID' ? 'LUNAS' : formatRupiah(totals.remainingDue)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Notes + Signature */}
        <div className="mt-auto pt-10">
          <div className="grid grid-cols-1 gap-8 border-t border-slate-100 pt-6 sm:grid-cols-[1.3fr_1fr] sm:items-end">
            <div>
              {doc.notes && (
                <>
                  <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                    {isKwitansi ? 'Catatan' : 'Catatan / Syarat Pembayaran'}
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                    {doc.notes}
                  </p>
                </>
              )}
            </div>

            <div className="text-center sm:ml-auto sm:w-52">
              <p className="text-xs text-slate-500">
                {signCity}, {formatDateID(doc.date, 'long')}
              </p>
              <p className="text-xs text-slate-500">Hormat kami,</p>
              <div className="mx-auto mt-14 w-40 border-b border-slate-300" />
              <p className="mt-2 text-sm font-bold text-slate-900">
                {sender.signName || sender.businessName || 'Penerima'}
              </p>
              {sender.signTitle && (
                <p className="text-[11px] text-slate-500">{sender.signTitle}</p>
              )}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[10px] text-slate-400">
            <span>
              {doc.docType} • {doc.invoiceNumber || '-'}
            </span>
            <span>Dibuat dengan AI Invoice &amp; Kwitansi Generator</span>
          </div>
        </div>
      </div>
    </div>
  );
}
