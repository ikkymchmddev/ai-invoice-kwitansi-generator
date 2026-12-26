export const MAX_PROMPT_LENGTH = 2000;

export const INVOICE_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    docType: {
      type: 'STRING',
      enum: ['INVOICE', 'KWITANSI'],
      description:
        'Gunakan "KWITANSI" jika pengguna meminta kwitansi/kuitansi/tanda terima/bukti pembayaran/sudah lunas/telah diterima. Selain itu gunakan "INVOICE".',
    },
    invoiceNumber: {
      type: 'STRING',
      description:
        'Nomor dokumen rapi. Format default INV/YYYY/MM/NNN untuk INVOICE dan KWT/YYYY/MM/NNN untuk KWITANSI jika pengguna tidak menyebut nomor khusus.',
    },
    date: {
      type: 'STRING',
      description: 'Tanggal terbit dokumen dalam format YYYY-MM-DD.',
    },
    dueDate: {
      type: 'STRING',
      description:
        'Tanggal jatuh tempo dalam format YYYY-MM-DD. Untuk KWITANSI boleh sama dengan date.',
    },
    clientName: {
      type: 'STRING',
      description: 'Nama klien, pelanggan, toko, atau perusahaan penerima.',
    },
    clientContact: {
      type: 'STRING',
      description: 'Nomor telepon/WhatsApp atau email klien jika disebutkan, selain itu string kosong.',
    },
    clientAddress: {
      type: 'STRING',
      description: 'Alamat klien jika disebutkan, selain itu string kosong.',
    },
    items: {
      type: 'ARRAY',
      description: 'Daftar produk atau jasa yang ditagihkan atau dibayarkan. Minimal 1 item.',
      items: {
        type: 'OBJECT',
        properties: {
          name: {
            type: 'STRING',
            description: 'Nama barang atau jasa secara ringkas dan profesional.',
          },
          qty: {
            type: 'NUMBER',
            description: 'Jumlah kuantitas item (minimal 1 jika tidak disebutkan).',
          },
          unitPrice: {
            type: 'NUMBER',
            description: 'Harga satuan dalam Rupiah penuh (angka bulat, tanpa simbol Rp/titik). Contoh: 750rb = 750000, 1.5jt = 1500000.',
          },
        },
        required: ['name', 'qty', 'unitPrice'],
      },
    },
    discount: {
      type: 'OBJECT',
      description: 'Diskon opsional. Gunakan type "none" dan value 0 jika tidak ada diskon.',
      properties: {
        type: {
          type: 'STRING',
          enum: ['none', 'percent', 'nominal'],
        },
        value: {
          type: 'NUMBER',
          description: 'Nilai persen (0-100) jika type "percent", atau nominal Rupiah jika type "nominal".',
        },
      },
      required: ['type', 'value'],
    },
    dpPercent: {
      type: 'NUMBER',
      description: 'Persentase DP/uang muka (0-100) jika disebutkan dalam persen. Isi 0 jika tidak ada atau jika DP berupa nominal.',
    },
    dpAmount: {
      type: 'NUMBER',
      description: 'Nominal DP/uang muka dalam Rupiah jika disebutkan dalam nominal. Isi 0 jika tidak ada atau jika DP berupa persen.',
    },
    taxEnabled: {
      type: 'BOOLEAN',
      description: 'true hanya jika pengguna secara eksplisit menyebut PPN atau pajak.',
    },
    taxRate: {
      type: 'NUMBER',
      description: 'Tarif pajak dalam persen (default 11 untuk PPN Indonesia).',
    },
    paymentMethod: {
      type: 'STRING',
      description: 'Metode pembayaran jika disebutkan (mis. Transfer BCA, QRIS, Tunai), selain itu string kosong.',
    },
    notes: {
      type: 'STRING',
      description: 'Catatan atau syarat pembayaran singkat dan profesional dalam bahasa Indonesia.',
    },
  },
  required: [
    'docType',
    'invoiceNumber',
    'date',
    'dueDate',
    'clientName',
    'clientContact',
    'clientAddress',
    'items',
    'discount',
    'dpPercent',
    'dpAmount',
    'taxEnabled',
    'taxRate',
    'paymentMethod',
    'notes',
  ],
};

export function getFallbackTodayISO() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

export function isValidDateISO(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const check = new Date(Date.UTC(y, m - 1, d));
  return (
    check.getUTCFullYear() === y &&
    check.getUTCMonth() === m - 1 &&
    check.getUTCDate() === d
  );
}

export function addDaysISO(isoDate, days) {
  const base = isValidDateISO(isoDate) ? isoDate : getFallbackTodayISO();
  const [y, m, d] = base.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1, d + days));
  const ty = target.getUTCFullYear();
  const tm = String(target.getUTCMonth() + 1).padStart(2, '0');
  const td = String(target.getUTCDate()).padStart(2, '0');
  return `${ty}-${tm}-${td}`;
}

export function generateInvoiceNumber(docType = 'INVOICE', isoDate, nextSeq = 1) {
  const safeDate = isValidDateISO(isoDate) ? isoDate : getFallbackTodayISO();
  const [year, month] = safeDate.split('-');
  const prefix = docType === 'KWITANSI' ? 'KWT' : 'INV';
  const seqNum = Math.max(1, Math.min(9999, Math.floor(Number(nextSeq) || 1)));
  return `${prefix}/${year}/${month}/${String(seqNum).padStart(3, '0')}`;
}

function cleanText(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanMultilineText(value, maxLen = 600) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function toFiniteNumber(value, fallback = 0) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^\d.,-]/g, '').replace(',', '.');
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function sanitizeInvoicePayload(raw, options = {}) {
  const safeRaw = raw && typeof raw === 'object' ? raw : {};
  const baseDate = isValidDateISO(options.baseDate) ? options.baseDate : getFallbackTodayISO();
  const nextSeq = Math.max(1, Math.min(9999, Math.floor(Number(options.nextSeq) || 1)));

  const docType =
    String(safeRaw.docType || '').toUpperCase().trim() === 'KWITANSI'
      ? 'KWITANSI'
      : 'INVOICE';

  const date = isValidDateISO(safeRaw.date) ? safeRaw.date : baseDate;

  let dueDate = isValidDateISO(safeRaw.dueDate) ? safeRaw.dueDate : '';
  if (!dueDate) {
    dueDate = docType === 'KWITANSI' ? date : addDaysISO(date, 7);
  } else if (docType === 'INVOICE' && dueDate < date) {
    dueDate = date;
  }

  const rawNumber = cleanText(safeRaw.invoiceNumber, 40);
  const invoiceNumber = rawNumber || generateInvoiceNumber(docType, date, nextSeq);

  const clientName = cleanText(safeRaw.clientName, 140) || 'Nama Klien';
  const clientContact = cleanText(safeRaw.clientContact, 120);
  const clientAddress = cleanMultilineText(safeRaw.clientAddress, 280);

  const rawItems = Array.isArray(safeRaw.items) ? safeRaw.items : [];
  const sanitizedItems = rawItems
    .slice(0, 50)
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const name = cleanText(item.name, 180);
      if (!name) return null;
      const qtyRaw = toFiniteNumber(item.qty, 1);
      const qty = Math.min(100000, Math.max(0.01, Math.round(qtyRaw * 100) / 100));
      const unitPriceRaw = toFiniteNumber(item.unitPrice, 0);
      const unitPrice = Math.min(100000000000, Math.max(0, Math.round(unitPriceRaw)));
      return { name, qty, unitPrice };
    })
    .filter(Boolean);

  const items =
    sanitizedItems.length > 0
      ? sanitizedItems
      : [{ name: 'Jasa / Produk', qty: 1, unitPrice: 0 }];

  // Normalize discount
  let discount = { type: 'none', value: 0 };
  if (typeof safeRaw.discount === 'number' && safeRaw.discount > 0) {
    discount = {
      type: 'nominal',
      value: Math.min(100000000000, Math.round(safeRaw.discount)),
    };
  } else if (safeRaw.discount && typeof safeRaw.discount === 'object') {
    const rawType = String(safeRaw.discount.type || '').toLowerCase().trim();
    const rawVal = toFiniteNumber(safeRaw.discount.value, 0);
    if ((rawType === 'percent' || rawType === 'persen' || rawType === '%') && rawVal > 0) {
      discount = {
        type: 'percent',
        value: Math.min(100, Math.round(rawVal * 100) / 100),
      };
    } else if ((rawType === 'nominal' || rawType === 'amount' || rawType === 'fixed') && rawVal > 0) {
      discount = {
        type: 'nominal',
        value: Math.min(100000000000, Math.round(rawVal)),
      };
    }
  }

  // Normalize DP (prefer percent if both > 0)
  let dpPercent = Math.min(100, Math.max(0, Math.round(toFiniteNumber(safeRaw.dpPercent, 0) * 100) / 100));
  let dpAmount = Math.min(100000000000, Math.max(0, Math.round(toFiniteNumber(safeRaw.dpAmount, 0))));
  if (dpPercent > 0) {
    dpAmount = 0;
  }

  const taxEnabled = Boolean(safeRaw.taxEnabled);
  const taxRateRaw = toFiniteNumber(safeRaw.taxRate, 11);
  const taxRate = Math.min(100, Math.max(0, Math.round(taxRateRaw * 100) / 100)) || 11;

  const paymentMethod = cleanText(safeRaw.paymentMethod, 80);
  const defaultNotes =
    docType === 'KWITANSI'
      ? 'Pembayaran telah diterima dengan sah. Simpan kwitansi ini sebagai bukti pembayaran yang valid.'
      : 'Mohon lakukan pembayaran sebelum tanggal jatuh tempo ke rekening yang tertera.';
  const notes = cleanMultilineText(safeRaw.notes, 600) || defaultNotes;

  return {
    docType,
    invoiceNumber,
    date,
    dueDate,
    clientName,
    clientContact,
    clientAddress,
    items,
    discount,
    dpPercent,
    dpAmount,
    taxEnabled,
    taxRate,
    paymentMethod,
    notes,
  };
}
