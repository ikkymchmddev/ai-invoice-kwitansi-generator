export function getLocalTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(isoDate, days) {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(isoDate || '') ? isoDate : getLocalTodayISO();
  const [y, m, d] = base.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1, d + days));
  const ty = target.getUTCFullYear();
  const tm = String(target.getUTCMonth() + 1).padStart(2, '0');
  const td = String(target.getUTCDate()).padStart(2, '0');
  return `${ty}-${tm}-${td}`;
}

const MONTHS_LONG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatDateID(isoDate, style = 'long') {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '-';
  const [y, m, d] = isoDate.split('-').map(Number);
  const monthNames = style === 'short' ? MONTHS_SHORT : MONTHS_LONG;
  const month = monthNames[m - 1];
  if (!month) return isoDate;
  return `${d} ${month} ${y}`;
}

export function formatNumberID(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatRupiah(value) {
  const num = Number(value);
  const safe = Number.isFinite(num) ? Math.round(num) : 0;
  const abs = Math.abs(safe);
  const formatted = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(abs);
  return safe < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

const SATUAN = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas',
];

function terbilangRaw(n) {
  const num = Math.floor(Math.abs(n));
  if (num < 12) return SATUAN[num];
  if (num < 20) return `${terbilangRaw(num - 10)} Belas`;
  if (num < 100) {
    const tens = terbilangRaw(Math.floor(num / 10));
    const rem = num % 10;
    return `${tens} Puluh${rem ? ` ${terbilangRaw(rem)}` : ''}`;
  }
  if (num < 200) {
    const rem = num - 100;
    return `Seratus${rem ? ` ${terbilangRaw(rem)}` : ''}`;
  }
  if (num < 1000) {
    const hundreds = terbilangRaw(Math.floor(num / 100));
    const rem = num % 100;
    return `${hundreds} Ratus${rem ? ` ${terbilangRaw(rem)}` : ''}`;
  }
  if (num < 2000) {
    const rem = num - 1000;
    return `Seribu${rem ? ` ${terbilangRaw(rem)}` : ''}`;
  }
  if (num < 1000000) {
    const thousands = terbilangRaw(Math.floor(num / 1000));
    const rem = num % 1000;
    return `${thousands} Ribu${rem ? ` ${terbilangRaw(rem)}` : ''}`;
  }
  if (num < 1000000000) {
    const millions = terbilangRaw(Math.floor(num / 1000000));
    const rem = num % 1000000;
    return `${millions} Juta${rem ? ` ${terbilangRaw(rem)}` : ''}`;
  }
  if (num < 1000000000000) {
    const billions = terbilangRaw(Math.floor(num / 1000000000));
    const rem = num % 1000000000;
    return `${billions} Miliar${rem ? ` ${terbilangRaw(rem)}` : ''}`;
  }
  const trillions = terbilangRaw(Math.floor(num / 1000000000000));
  const rem = num % 1000000000000;
  return `${trillions} Triliun${rem ? ` ${terbilangRaw(rem)}` : ''}`;
}

export function terbilang(value) {
  const rounded = Math.round(Number(value) || 0);
  if (rounded === 0) return 'Nol Rupiah';
  const prefix = rounded < 0 ? 'Minus ' : '';
  return `${prefix}${terbilangRaw(rounded).replace(/\s+/g, ' ').trim()} Rupiah`;
}

export function sanitizeFilename(value, fallback = 'dokumen') {
  const cleaned = String(value || '')
    .trim()
    .replace(/[\/\\:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return cleaned || fallback;
}

export function getInitials(name) {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'AI';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
