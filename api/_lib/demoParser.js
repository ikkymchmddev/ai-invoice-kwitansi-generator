import {
  addDaysISO,
  generateInvoiceNumber,
  getFallbackTodayISO,
  isValidDateISO,
  sanitizeInvoicePayload,
} from './schema.js';

/**
 * Mengonversi format angka/nominal bahasa Indonesia (mis. "750rb", "1,5jt", "Rp 2.500.000") ke integer.
 */
function parseIndonesianAmount(raw) {
  if (!raw) return 0;
  let str = raw.toLowerCase().replace(/rp\.?\s*/g, '').trim();

  const unitMatch = str.match(/([\d.,]+)\s*(jt|juta|miliar|milyar|rb|ribu|k)\b/);
  if (unitMatch) {
    const numStr = unitMatch[1];
    const unit = unitMatch[2];
    let num;
    if (numStr.includes(',') && numStr.includes('.')) {
      num = Number(numStr.replace(/\./g, '').replace(',', '.'));
    } else if (numStr.includes(',')) {
      num = Number(numStr.replace(',', '.'));
    } else {
      num = Number(numStr);
    }
    if (!Number.isFinite(num)) return 0;
    if (unit === 'miliar' || unit === 'milyar') return Math.round(num * 1000000000);
    if (unit === 'jt' || unit === 'juta') return Math.round(num * 1000000);
    return Math.round(num * 1000);
  }

  // Format angka ribuan Indonesia dengan titik/koma, mis. 2.500.000 atau 750000
  const normalized = str.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.');
  const val = Number(normalized);
  return Number.isFinite(val) ? Math.round(val) : 0;
}

const AMOUNT_TOKEN_REGEX =
  /(?:rp\.?\s*)?\d{1,3}(?:[.,]\d{3})+(?:[.,]\d+)?|(?:rp\.?\s*)?\d+(?:[.,]\d+)?\s*(?:jt|juta|rb|ribu|k|miliar|milyar)\b|(?:rp\.?\s*)\d+(?:[.,]\d+)?|\b\d{4,}\b/i;

function extractClientName(text) {
  const fullPrefixPattern =
    /(?:untuk|kepada|klien|client|customer|dari|a\/n|atas nama)\s+((?:(?:pt\.?|cv\.?|ud\.?|toko|warung|studio|bapak|pak|ibu|bu|kak|mas|mbak)\s+)?[a-zA-Z0-9][a-zA-Z0-9.&'’\-\s]{1,50}?)(?=\s*(?:,|;|\.|(?:\+62|62|0)8\d{7,}|[\w.+-]+@|dp\b|uang muka\b|diskon\b|potongan\b|ppn\b|pajak\b|jatuh tempo\b|tempo\b|due\b|transfer\b|via\b|bayar\b|pembayaran\b|tunai\b|cash\b|qris\b|no\b|wa\b|telp\b|hp\b|email\b|alamat\b|yang\b|sebesar\b|senilai\b|$))/i;

  const match = text.match(fullPrefixPattern);
  if (!match) return '';

  return match[1]
    .replace(/(?:\+62|62|0)8\d{7,12}/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\b(pt|cv|ud)\b/gi, (m) => m.toUpperCase())
    .replace(/(^|\s)([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
}

function extractContact(text) {
  const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
  if (emailMatch) return emailMatch[0];
  const phoneMatch = text.match(/(?:\+62|62|0)8\d{7,12}/);
  if (phoneMatch) return phoneMatch[0];
  return '';
}

function extractPaymentMethod(text) {
  const bankMatch = text.match(/\b(?:transfer\s+)?(bca|mandiri|bni|bri|bsi|cimb|permata|jago|seabank|gopay|ovo|dana|shopeepay|qris)\b/i);
  if (bankMatch) {
    const channel = bankMatch[1].toUpperCase();
    if (['QRIS', 'GOPAY', 'OVO', 'DANA', 'SHOPEEPAY'].includes(channel)) {
      return channel === 'QRIS' ? 'QRIS' : `E-Wallet ${channel}`;
    }
    return `Transfer ${channel}`;
  }
  if (/\b(tunai|cash)\b/i.test(text)) return 'Tunai';
  if (/\btransfer(?:\s+bank)?\b/i.test(text)) return 'Transfer Bank';
  return '';
}

function extractDueDate(text, baseDate, docType) {
  if (/\bbesok\b/i.test(text)) return addDaysISO(baseDate, 1);
  if (/\blusa\b/i.test(text)) return addDaysISO(baseDate, 2);
  if (/\bminggu depan\b/i.test(text)) return addDaysISO(baseDate, 7);
  if (/\bbulan depan\b/i.test(text)) return addDaysISO(baseDate, 30);

  const daysMatch = text.match(/(?:jatuh tempo|tempo|due(?:\s*date)?|maksimal|paling lambat)\s*(?:dalam\s*)?(\d{1,3})\s*(hari|minggu|bulan)(?:\s+lagi)?/i);
  if (daysMatch) {
    const count = Number(daysMatch[1]);
    const unit = daysMatch[2].toLowerCase();
    if (unit === 'minggu') return addDaysISO(baseDate, count * 7);
    if (unit === 'bulan') return addDaysISO(baseDate, count * 30);
    return addDaysISO(baseDate, count);
  }

  const explicitDays = text.match(/(\d{1,3})\s*hari(?:\s+lagi|\s+ke depan)/i);
  if (explicitDays) {
    return addDaysISO(baseDate, Number(explicitDays[1]));
  }

  return docType === 'KWITANSI' ? baseDate : addDaysISO(baseDate, 7);
}

function cleanItemName(raw) {
  return raw
    .replace(/^(?:buatkan|buatin|bikin(?:kan)?|tolong|mohon|saya mau|cetak|terbitkan|kirim(?:kan)?)\s+/i, '')
    .replace(/^(?:invoice|inv|tagihan|faktur|kwitansi|kuitansi|tanda terima|bukti pembayaran)\s+/i, '')
    .replace(/^(?:sebesar|senilai|untuk pembayaran|pembayaran|atas|berupa|dengan rincian|rincian)\s+/i, '')
    .replace(/\b(?:seharga|harga|sebesar|senilai|total|@|masing-masing|per item|per pcs|per buah)\s*$/i, '')
    .replace(/[,;:\-–+]+$/g, '')
    .replace(/^[,;:\-–+]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function capitalizeFirst(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function extractItems(workingText) {
  // Remove trailing clauses already extracted
  let cleaned = workingText
    .replace(/(?:jatuh tempo|tempo|due(?:\s*date)?|paling lambat)\s*[^,;\n.]*/gi, ' ')
    .replace(/\b(?:dp|uang muka)\s*(?:sebesar\s*)?(?:\d+(?:[.,]\d+)?\s*%|\s*(?:rp\.?\s*)?\d[\d.,]*\s*(?:jt|juta|rb|ribu|k)?)/gi, ' ')
    .replace(/\b(?:diskon|potongan|disc)\s*(?:sebesar\s*)?(?:\d+(?:[.,]\d+)?\s*%|\s*(?:rp\.?\s*)?\d[\d.,]*\s*(?:jt|juta|rb|ribu|k)?)/gi, ' ')
    .replace(/\b(?:plus|termasuk|tambah|dengan|kena)?\s*(?:ppn|pajak)\s*(?:\d+(?:[.,]\d+)?\s*%)?/gi, ' ')
    .replace(/\b(?:via|metode|pembayaran|bayar)\s+(?:transfer(?:\s+\w+)?|tunai|cash|qris|gopay|ovo|dana|shopeepay)/gi, ' ')
    .replace(/\b(?:transfer\s+(?:bca|mandiri|bni|bri|bsi|cimb|permata|jago|seabank|bank)|tunai|cash|qris)\b/gi, ' ')
    .replace(/(?:untuk|kepada|klien|client|customer|dari|a\/n|atas nama)\s+(?:(?:pt\.?|cv\.?|ud\.?|toko|warung|studio|bapak|pak|ibu|bu|kak|mas|mbak)\s+)?[a-zA-Z0-9][a-zA-Z0-9.&'’\-\s]{1,50}?(?=\s*(?:,|;|\.|$))/gi, ' ')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, ' ')
    .replace(/(?:\+62|62|0)8\d{7,12}/g, ' ')
    .replace(/\b(?:sudah\s+)?lunas\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Split candidates by "+", ";", or "," (only if comma isn't inside a number like 1,5jt or 1,000)
  const segments = cleaned
    .split(/\s*\+\s*|\s*;\s*|,(?!\d)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);

  const items = [];
  for (const seg of segments) {
    const amountMatch = seg.match(AMOUNT_TOKEN_REGEX);
    if (!amountMatch) continue;

    let price = parseIndonesianAmount(amountMatch[0]);
    if (price <= 0) continue;

    // Remove the price token to extract qty & item description
    const beforeAndAfter = (
      seg.slice(0, amountMatch.index) +
      ' ' +
      seg.slice(amountMatch.index + amountMatch[0].length)
    )
      .replace(/@/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    let qty = 1;
    let desc = beforeAndAfter;
    const qtyMatch = beforeAndAfter.match(/(?:^|\s)(\d{1,4})\s*(?:x|pcs|buah|unit|paket|bulan|bln|jam|orang|lembar|set|lusin|box)?\s+([a-zA-Z].*)$/i);
    const hasExplicitPriceMarker = /@|per\s+(?:item|pcs|buah|unit|paket|orang|jam)|masing-masing/i.test(seg);
    if (qtyMatch) {
      const parsedQty = Number(qtyMatch[1]);
      if (parsedQty > 0 && parsedQty <= 1000) {
        const isLusin = /\blusin\b/i.test(beforeAndAfter);
        qty = isLusin ? parsedQty * 12 : parsedQty;
        desc = qtyMatch[2].replace(/^(?:x|pcs|buah|unit|paket|bulan|bln|jam|orang|lembar|set|lusin|box)\s+/i, '').trim();
        // If user wrote "2 desain feed total 300rb", keep unitPrice=150rb when "total" appears
        if (/\btotal\b/i.test(seg) && !hasExplicitPriceMarker && qty > 1) {
          price = Math.round(price / qty);
        }
      }
    }

    const name = capitalizeFirst(cleanItemName(desc)) || 'Jasa / Produk';
    items.push({ name, qty, unitPrice: price });
  }

  if (items.length > 0) return items;

  // Fallback: pick first amount anywhere in raw text
  const anyAmount = workingText.match(AMOUNT_TOKEN_REGEX);
  const fallbackPrice = anyAmount ? parseIndonesianAmount(anyAmount[0]) : 0;
  const fallbackName = capitalizeFirst(
    cleanItemName(anyAmount ? cleaned.replace(anyAmount[0], '') : cleaned)
  );
  return [
    {
      name: fallbackName || 'Jasa / Produk',
      qty: 1,
      unitPrice: fallbackPrice,
    },
  ];
}

export function parsePromptWithDemo(prompt, options = {}) {
  const baseDate = isValidDateISO(options.baseDate) ? options.baseDate : getFallbackTodayISO();
  const nextSeq = Math.max(1, Math.min(9999, Math.floor(Number(options.nextSeq) || 1)));
  const text = String(prompt || '').trim();

  const isKwitansi = /\b(kwitansi|kuitansi|tanda terima|bukti pembayaran|telah diterima|sudah dibayar|pelunasan)\b/i.test(text);
  const docType = isKwitansi ? 'KWITANSI' : 'INVOICE';

  const clientName = extractClientName(text) || 'Nama Klien';
  const clientContact = extractContact(text);
  const paymentMethod = extractPaymentMethod(text);
  const dueDate = extractDueDate(text, baseDate, docType);

  // Extract DP
  let dpPercent = 0;
  let dpAmount = 0;
  const dpPercentMatch = text.match(/(?:dp|uang muka|panjar)\s*(?:sebesar\s*)?(\d{1,3}(?:[.,]\d+)?)\s*%/i);
  if (dpPercentMatch) {
    dpPercent = Number(dpPercentMatch[1].replace(',', '.'));
  } else {
    const dpNominalMatch = text.match(
      /(?:dp|uang muka|panjar)\s*(?:sebesar\s*)?((?:rp\.?\s*)?\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?\s*(?:jt|juta|rb|ribu|k)|(?:rp\.?\s*)\d+)/i
    );
    if (dpNominalMatch) {
      dpAmount = parseIndonesianAmount(dpNominalMatch[1]);
    }
  }

  // Extract Discount
  let discount = { type: 'none', value: 0 };
  const discPercentMatch = text.match(/(?:diskon|potongan|disc)\s*(?:sebesar\s*)?(\d{1,3}(?:[.,]\d+)?)\s*%/i);
  if (discPercentMatch) {
    discount = {
      type: 'percent',
      value: Number(discPercentMatch[1].replace(',', '.')),
    };
  } else {
    const discNominalMatch = text.match(
      /(?:diskon|potongan|disc)\s*(?:sebesar\s*)?((?:rp\.?\s*)?\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?\s*(?:jt|juta|rb|ribu|k)|(?:rp\.?\s*)\d+)/i
    );
    if (discNominalMatch) {
      discount = {
        type: 'nominal',
        value: parseIndonesianAmount(discNominalMatch[1]),
      };
    }
  }

  // Extract Tax / PPN
  const taxMatch = text.match(/\b(?:ppn|pajak)\s*(?:sebesar\s*)?(\d{1,2}(?:[.,]\d+)?)\s*%/i);
  const taxEnabled = Boolean(taxMatch || /\b(?:plus|tambah|dengan|kena)\s+(?:ppn|pajak)\b/i.test(text) || /\bppn\b/i.test(text));
  const taxRate = taxMatch ? Number(taxMatch[1].replace(',', '.')) : 11;

  const items = extractItems(text);

  let notes;
  if (docType === 'KWITANSI') {
    notes = paymentMethod
      ? `Pembayaran telah diterima melalui ${paymentMethod}. Simpan kwitansi ini sebagai bukti transaksi yang sah.`
      : 'Pembayaran telah diterima dengan sah. Simpan kwitansi ini sebagai bukti transaksi.';
  } else if (dpPercent > 0) {
    notes = `DP sebesar ${dpPercent}% dibayarkan di awal pengerjaan. Pelunasan sisa tagihan paling lambat pada tanggal jatuh tempo.`;
  } else if (dpAmount > 0) {
    notes = 'DP / uang muka dibayarkan di awal pengerjaan. Pelunasan sisa tagihan paling lambat pada tanggal jatuh tempo.';
  } else {
    notes = 'Mohon lakukan pembayaran sebelum tanggal jatuh tempo ke rekening yang tertera. Terima kasih atas kepercayaan Anda.';
  }

  return sanitizeInvoicePayload(
    {
      docType,
      invoiceNumber: generateInvoiceNumber(docType, baseDate, nextSeq),
      date: baseDate,
      dueDate,
      clientName,
      clientContact,
      clientAddress: '',
      items,
      discount,
      dpPercent,
      dpAmount,
      taxEnabled,
      taxRate,
      paymentMethod,
      notes,
    },
    { baseDate, nextSeq }
  );
}
