function toSafeNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Menghitung seluruh metrik keuangan dokumen secara akurat di sisi klien.
 */
export function calculateTotals(doc) {
  const items = Array.isArray(doc?.items) ? doc.items : [];

  const itemTotals = items.map((item) => {
    const qty = Math.max(0, toSafeNumber(item?.qty, 0));
    const unitPrice = Math.max(0, toSafeNumber(item?.unitPrice, 0));
    return Math.round(qty * unitPrice);
  });

  const subtotal = itemTotals.reduce((sum, val) => sum + val, 0);

  const discountType = doc?.discountType || 'none';
  const rawDiscountValue = Math.max(0, toSafeNumber(doc?.discountValue, 0));
  let discountAmount = 0;
  if (discountType === 'percent') {
    discountAmount = Math.round(subtotal * (clamp(rawDiscountValue, 0, 100) / 100));
  } else if (discountType === 'nominal') {
    discountAmount = Math.round(Math.min(rawDiscountValue, subtotal));
  }

  const taxableAmount = Math.max(0, subtotal - discountAmount);

  const taxEnabled = Boolean(doc?.taxEnabled);
  const taxRate = clamp(toSafeNumber(doc?.taxRate, 11), 0, 100);
  const taxAmount = taxEnabled ? Math.round(taxableAmount * (taxRate / 100)) : 0;

  const grandTotal = taxableAmount + taxAmount;

  const dpType = doc?.dpType || 'none';
  const rawDpValue = Math.max(0, toSafeNumber(doc?.dpValue, 0));
  let dpAmount = 0;
  let effectiveDpPercent = 0;

  if (dpType === 'percent' && rawDpValue > 0) {
    effectiveDpPercent = clamp(rawDpValue, 0, 100);
    dpAmount = Math.round(grandTotal * (effectiveDpPercent / 100));
  } else if (dpType === 'amount' && rawDpValue > 0) {
    dpAmount = Math.round(Math.min(rawDpValue, grandTotal));
    effectiveDpPercent = grandTotal > 0 ? Math.round((dpAmount / grandTotal) * 1000) / 10 : 0;
  }

  const isKwitansi = doc?.docType === 'KWITANSI';
  const markedPaid = Boolean(doc?.markPaid) && !isKwitansi;

  let remainingDue;
  let paidAmountForReceipt;
  let status;
  let statusLabel;

  if (isKwitansi) {
    if (dpAmount > 0 && dpAmount < grandTotal) {
      paidAmountForReceipt = dpAmount;
      remainingDue = Math.max(0, grandTotal - dpAmount);
      status = 'PARTIAL';
      statusLabel = 'PEMBAYARAN DP';
    } else {
      paidAmountForReceipt = grandTotal;
      remainingDue = 0;
      status = 'PAID';
      statusLabel = 'LUNAS';
    }
  } else {
    if (markedPaid || (grandTotal > 0 && dpAmount >= grandTotal)) {
      remainingDue = 0;
      paidAmountForReceipt = grandTotal;
      status = 'PAID';
      statusLabel = 'LUNAS';
    } else if (dpAmount > 0) {
      remainingDue = Math.max(0, grandTotal - dpAmount);
      paidAmountForReceipt = dpAmount;
      status = 'PARTIAL';
      statusLabel = effectiveDpPercent > 0 ? `DP ${effectiveDpPercent}%` : 'DP DITERIMA';
    } else {
      remainingDue = grandTotal;
      paidAmountForReceipt = 0;
      status = 'UNPAID';
      statusLabel = 'BELUM LUNAS';
    }
  }

  return {
    itemTotals,
    subtotal,
    discountType,
    discountValue: rawDiscountValue,
    discountAmount,
    taxableAmount,
    taxEnabled,
    taxRate,
    taxAmount,
    grandTotal,
    dpType,
    dpAmount,
    effectiveDpPercent,
    paidAmountForReceipt,
    remainingDue,
    status,
    statusLabel,
  };
}
