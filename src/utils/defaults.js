import { addDaysISO, getLocalTodayISO } from './formatters.js';

export const QUICK_PROMPTS = [
  {
    id: 'landing-dp',
    label: 'Landing Page + DP 50%',
    prompt:
      'Buatkan invoice jasa bikin landing page 750rb untuk Toko Berkah, DP 50%, jatuh tempo 3 hari lagi.',
  },
  {
    id: 'social-multi',
    label: 'Multi-item + Diskon + PPN',
    prompt:
      'Invoice 3 desain feed Instagram @150rb + 1 video reels 350rb untuk Kopi Senja, diskon 10%, PPN 11%, jatuh tempo 7 hari lagi.',
  },
  {
    id: 'kwitansi-lunas',
    label: 'Kwitansi Pelunasan',
    prompt:
      'Buatkan kwitansi pelunasan jasa foto produk dan editing 1,5jt dari Studio Kirana, transfer BCA.',
  },
  {
    id: 'web-company',
    label: 'Website + DP Nominal',
    prompt:
      'Invoice pembuatan website company profile 4,5jt untuk PT Bintang Timur, diskon 300rb, DP 1,5jt, jatuh tempo 14 hari lagi.',
  },
];

export const DEFAULT_SENDER = {
  businessName: 'Kreasi Digital Studio',
  contact: '0812-3456-7890',
  email: 'halo@kreasidigital.id',
  address: 'Jl. Merdeka No. 45, Bandung',
  bankName: 'BCA',
  bankAccount: '1234567890',
  bankHolder: 'Kreasi Digital Studio',
  signCity: 'Bandung',
  signName: 'Andi Pratama',
  signTitle: 'Founder / Freelancer',
  logoDataUrl: '',
};

export function createItemId() {
  return `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDocId() {
  return `doc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Menghitung nomor urut berikutnya berdasarkan riwayat yang tersimpan di localStorage.
 */
export function getNextSequenceNumber(docType, isoDate, history = []) {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(isoDate || '') ? isoDate : getLocalTodayISO();
  const [year, month] = safeDate.split('-');
  const prefix = docType === 'KWITANSI' ? 'KWT' : 'INV';
  const regex = new RegExp(`^${prefix}\\/${year}\\/${month}\\/(\\d+)$`, 'i');

  let maxSeq = 0;
  for (const entry of history) {
    const num = String(entry?.invoiceNumber || '').trim();
    const match = num.match(regex);
    if (match) {
      const seq = Number(match[1]);
      if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  return maxSeq + 1;
}

export function formatDocNumber(docType, isoDate, seq = 1) {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(isoDate || '') ? isoDate : getLocalTodayISO();
  const [year, month] = safeDate.split('-');
  const prefix = docType === 'KWITANSI' ? 'KWT' : 'INV';
  const safeSeq = Math.max(1, Math.min(9999, Math.floor(Number(seq) || 1)));
  return `${prefix}/${year}/${month}/${String(safeSeq).padStart(3, '0')}`;
}

export function createInitialDocument(sender = DEFAULT_SENDER, history = []) {
  const today = getLocalTodayISO();
  const nextSeq = getNextSequenceNumber('INVOICE', today, history);

  return {
    id: createDocId(),
    docType: 'INVOICE',
    invoiceNumber: formatDocNumber('INVOICE', today, nextSeq),
    date: today,
    dueDate: addDaysISO(today, 3),
    clientName: 'Toko Berkah',
    clientContact: '0857-9876-5432',
    clientAddress: 'Jl. Ahmad Yani No. 18, Surabaya',
    items: [
      {
        id: createItemId(),
        name: 'Jasa Pembuatan Landing Page Responsif',
        qty: 1,
        unitPrice: 750000,
      },
    ],
    discountType: 'none',
    discountValue: 0,
    taxEnabled: false,
    taxRate: 11,
    dpType: 'percent',
    dpValue: 50,
    markPaid: false,
    paymentMethod: 'Transfer BCA',
    notes:
      'DP sebesar 50% dibayarkan di awal pengerjaan. Pelunasan sisa tagihan paling lambat pada tanggal jatuh tempo.',
    sender: { ...DEFAULT_SENDER, ...sender },
    source: 'sample',
    updatedAt: new Date().toISOString(),
  };
}

export function createBlankDocument(docType = 'INVOICE', sender = DEFAULT_SENDER, history = []) {
  const today = getLocalTodayISO();
  const nextSeq = getNextSequenceNumber(docType, today, history);
  return {
    id: createDocId(),
    docType,
    invoiceNumber: formatDocNumber(docType, today, nextSeq),
    date: today,
    dueDate: docType === 'KWITANSI' ? today : addDaysISO(today, 7),
    clientName: '',
    clientContact: '',
    clientAddress: '',
    items: [{ id: createItemId(), name: '', qty: 1, unitPrice: 0 }],
    discountType: 'none',
    discountValue: 0,
    taxEnabled: false,
    taxRate: 11,
    dpType: 'none',
    dpValue: 0,
    markPaid: false,
    paymentMethod: '',
    notes:
      docType === 'KWITANSI'
        ? 'Pembayaran telah diterima dengan sah. Simpan kwitansi ini sebagai bukti pembayaran.'
        : 'Mohon lakukan pembayaran sebelum tanggal jatuh tempo ke rekening yang tertera.',
    sender: { ...DEFAULT_SENDER, ...sender },
    source: 'manual',
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Mengonversi payload terstruktur dari /api/generate-invoice ke state editor aplikasi.
 */
export function applyApiPayloadToDocument(apiData, currentDoc, source = 'gemini') {
  const docType = apiData?.docType === 'KWITANSI' ? 'KWITANSI' : 'INVOICE';
  const today = getLocalTodayISO();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(apiData?.date || '') ? apiData.date : today;
  const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(apiData?.dueDate || '')
    ? apiData.dueDate
    : docType === 'KWITANSI'
      ? date
      : addDaysISO(date, 7);

  let discountType = 'none';
  let discountValue = 0;
  if (apiData?.discount && typeof apiData.discount === 'object') {
    if (apiData.discount.type === 'percent' && Number(apiData.discount.value) > 0) {
      discountType = 'percent';
      discountValue = Number(apiData.discount.value);
    } else if (apiData.discount.type === 'nominal' && Number(apiData.discount.value) > 0) {
      discountType = 'nominal';
      discountValue = Number(apiData.discount.value);
    }
  } else if (typeof apiData?.discount === 'number' && apiData.discount > 0) {
    discountType = 'nominal';
    discountValue = apiData.discount;
  }

  let dpType = 'none';
  let dpValue = 0;
  if (Number(apiData?.dpPercent) > 0) {
    dpType = 'percent';
    dpValue = Number(apiData.dpPercent);
  } else if (Number(apiData?.dpAmount) > 0) {
    dpType = 'amount';
    dpValue = Number(apiData.dpAmount);
  }

  const items =
    Array.isArray(apiData?.items) && apiData.items.length > 0
      ? apiData.items.map((item) => ({
          id: createItemId(),
          name: String(item?.name || 'Jasa / Produk'),
          qty: Number(item?.qty) > 0 ? Number(item.qty) : 1,
          unitPrice: Number(item?.unitPrice) >= 0 ? Number(item.unitPrice) : 0,
        }))
      : [{ id: createItemId(), name: 'Jasa / Produk', qty: 1, unitPrice: 0 }];

  return {
    ...currentDoc,
    id: createDocId(),
    docType,
    invoiceNumber:
      String(apiData?.invoiceNumber || '').trim() || formatDocNumber(docType, date, 1),
    date,
    dueDate,
    clientName: String(apiData?.clientName || ''),
    clientContact: String(apiData?.clientContact || ''),
    clientAddress: String(apiData?.clientAddress || ''),
    items,
    discountType,
    discountValue,
    taxEnabled: Boolean(apiData?.taxEnabled),
    taxRate: Number(apiData?.taxRate) > 0 ? Number(apiData.taxRate) : 11,
    dpType,
    dpValue,
    markPaid: false,
    paymentMethod: String(apiData?.paymentMethod || currentDoc?.paymentMethod || ''),
    notes: String(apiData?.notes || ''),
    source,
    updatedAt: new Date().toISOString(),
  };
}
