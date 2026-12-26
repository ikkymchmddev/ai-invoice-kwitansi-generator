import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  formatDateID,
  formatNumberID,
  formatRupiah,
  getInitials,
  sanitizeFilename,
  terbilang,
} from './formatters.js';

const COLORS = {
  indigo: [79, 70, 229],
  indigoSoft: [238, 242, 255],
  indigoBorder: [199, 210, 254],
  ink: [15, 23, 42],
  slate700: [51, 65, 85],
  slate500: [100, 116, 139],
  slate400: [148, 163, 184],
  slate300: [203, 213, 225],
  slate200: [226, 232, 240],
  slate100: [241, 245, 249],
  slate50: [248, 250, 252],
  emeraldBg: [236, 253, 245],
  emeraldText: [4, 120, 87],
  amberBg: [255, 251, 235],
  amberText: [180, 83, 9],
  roseBg: [255, 241, 242],
  roseText: [190, 18, 60],
  white: [255, 255, 255],
};

function getStatusColors(status) {
  if (status === 'PAID') return { bg: COLORS.emeraldBg, text: COLORS.emeraldText };
  if (status === 'PARTIAL') return { bg: COLORS.amberBg, text: COLORS.amberText };
  return { bg: COLORS.roseBg, text: COLORS.roseText };
}

function getBaseFilename(doc) {
  const prefix = doc.docType === 'KWITANSI' ? 'KWITANSI' : 'INVOICE';
  const num = sanitizeFilename(doc.invoiceNumber, 'DOC');
  const client = sanitizeFilename(doc.clientName, 'Klien');
  return `${prefix}_${num}_${client}`;
}

function drawBrandMark(pdf, sender, x, y, size = 14) {
  if (sender?.logoDataUrl && /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(sender.logoDataUrl)) {
    try {
      const format = /image\/png/i.test(sender.logoDataUrl)
        ? 'PNG'
        : /image\/webp/i.test(sender.logoDataUrl)
          ? 'WEBP'
          : 'JPEG';
      pdf.addImage(sender.logoDataUrl, format, x, y, size, size, undefined, 'FAST');
      return;
    } catch {
      // Fallback ke monogram jika format gambar tidak didukung jsPDF
    }
  }
  pdf.setFillColor(...COLORS.indigo);
  pdf.roundedRect(x, y, size, size, 2.5, 2.5, 'F');
  pdf.setTextColor(...COLORS.white);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10.5);
  pdf.text(getInitials(sender?.businessName || 'AI'), x + size / 2, y + size / 2 + 1.4, {
    align: 'center',
  });
}

function drawStatusPill(pdf, label, status, rightX, y) {
  const palette = getStatusColors(status);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  const textWidth = pdf.getTextWidth(label);
  const pillW = Math.max(22, textWidth + 7);
  const pillH = 6;
  pdf.setFillColor(...palette.bg);
  pdf.roundedRect(rightX - pillW, y, pillW, pillH, 1.5, 1.5, 'F');
  pdf.setTextColor(...palette.text);
  pdf.text(label, rightX - pillW / 2, y + 4.1, { align: 'center' });
}

function addPageFooters(pdf, doc) {
  const pageCount = pdf.getNumberOfPages();
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i += 1) {
    pdf.setPage(i);
    pdf.setDrawColor(...COLORS.slate200);
    pdf.setLineWidth(0.25);
    pdf.line(15, pageH - 14, pageW - 15, pageH - 14);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(...COLORS.slate400);
    pdf.text(
      `${doc.docType} • ${doc.invoiceNumber || '-'} • Dibuat dengan AI Invoice & Kwitansi Generator`,
      15,
      pageH - 9
    );
    pdf.text(`Halaman ${i} dari ${pageCount}`, pageW - 15, pageH - 9, { align: 'right' });
  }
}

function ensureSpace(pdf, currentY, neededHeight, marginTop = 18) {
  const pageH = pdf.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageH - 20) {
    pdf.addPage();
    return marginTop;
  }
  return currentY;
}

function drawSignatureBlock(pdf, sender, doc, rightX, y) {
  const blockW = 58;
  const centerX = rightX - blockW / 2;
  const city = sender?.signCity?.trim() || 'Indonesia';
  const dateText = formatDateID(doc.date, 'long');

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor(...COLORS.slate500);
  pdf.text(`${city}, ${dateText}`, centerX, y, { align: 'center' });
  pdf.text('Hormat kami,', centerX, y + 4.5, { align: 'center' });

  pdf.setDrawColor(...COLORS.slate300);
  pdf.setLineWidth(0.3);
  pdf.line(centerX - 24, y + 24, centerX + 24, y + 24);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.setTextColor(...COLORS.ink);
  pdf.text(sender?.signName || sender?.businessName || 'Penerima', centerX, y + 29, {
    align: 'center',
  });

  if (sender?.signTitle) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(...COLORS.slate500);
    pdf.text(sender.signTitle, centerX, y + 33.5, { align: 'center' });
  }
}

function renderInvoicePDF(pdf, doc, totals) {
  const pageW = pdf.internal.pageSize.getWidth();
  const margin = 15;
  const rightX = pageW - margin;
  const sender = doc.sender || {};

  // Accent bar
  pdf.setFillColor(...COLORS.indigo);
  pdf.rect(0, 0, pageW, 4, 'F');

  // Header left: logo + business info
  drawBrandMark(pdf, sender, margin, 14, 14);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.setTextColor(...COLORS.ink);
  pdf.text(sender.businessName || 'Nama Usaha / Freelancer', margin + 18, 19.5);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.2);
  pdf.setTextColor(...COLORS.slate500);
  const senderLines = [];
  if (sender.address) senderLines.push(sender.address);
  const contactLine = [sender.contact, sender.email].filter(Boolean).join('  •  ');
  if (contactLine) senderLines.push(contactLine);
  let headerLeftY = 24.5;
  for (const line of senderLines) {
    const wrapped = pdf.splitTextToSize(line, 92);
    pdf.text(wrapped, margin + 18, headerLeftY);
    headerLeftY += wrapped.length * 3.8;
  }

  // Header right: INVOICE title, number, status
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(22);
  pdf.setTextColor(...COLORS.indigo);
  pdf.text('INVOICE', rightX, 20.5, { align: 'right' });

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.setTextColor(...COLORS.slate700);
  pdf.text(doc.invoiceNumber || '-', rightX, 26.5, { align: 'right' });
  drawStatusPill(pdf, totals.statusLabel, totals.status, rightX, 29.5);

  let y = Math.max(41, headerLeftY + 7);
  pdf.setDrawColor(...COLORS.slate200);
  pdf.setLineWidth(0.35);
  pdf.line(margin, y, rightX, y);
  y += 6;

  // Client & Meta panel
  const colGap = 8;
  const leftCardW = 102;
  const rightCardW = pageW - margin * 2 - leftCardW - colGap;
  const rightCardX = margin + leftCardW + colGap;

  // Client info (left)
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(...COLORS.slate500);
  pdf.text('DITAGIHKAN KEPADA', margin, y + 3);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.setTextColor(...COLORS.ink);
  const clientNameLines = pdf.splitTextToSize(doc.clientName || 'Nama Klien', leftCardW - 2);
  pdf.text(clientNameLines, margin, y + 8.5);
  let clientY = y + 8.5 + clientNameLines.length * 4.5;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor(...COLORS.slate700);
  if (doc.clientContact) {
    pdf.text(doc.clientContact, margin, clientY);
    clientY += 4.2;
  }
  if (doc.clientAddress) {
    const addrLines = pdf.splitTextToSize(doc.clientAddress, leftCardW - 2);
    pdf.text(addrLines, margin, clientY);
    clientY += addrLines.length * 4;
  }

  // Meta card (right)
  const metaRows = [
    ['Tanggal Terbit', formatDateID(doc.date, 'long')],
    ['Jatuh Tempo', formatDateID(doc.dueDate, 'long')],
  ];
  if (doc.paymentMethod) metaRows.push(['Metode Bayar', doc.paymentMethod]);
  const metaHeight = Math.max(22, metaRows.length * 6.5 + 8);

  pdf.setFillColor(...COLORS.slate50);
  pdf.setDrawColor(...COLORS.slate200);
  pdf.setLineWidth(0.25);
  pdf.roundedRect(rightCardX, y, rightCardW, metaHeight, 2, 2, 'FD');

  let metaY = y + 6.5;
  for (const [label, val] of metaRows) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(...COLORS.slate500);
    pdf.text(label, rightCardX + 4, metaY);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.2);
    pdf.setTextColor(...COLORS.ink);
    pdf.text(val, rightCardX + rightCardW - 4, metaY, { align: 'right' });
    metaY += 6.5;
  }

  y = Math.max(clientY, y + metaHeight) + 8;

  // Item table
  const tableRows = (doc.items || []).map((item, idx) => [
    String(idx + 1),
    item.name || '-',
    formatNumberID(item.qty),
    formatRupiah(item.unitPrice),
    formatRupiah(totals.itemTotals[idx] ?? 0),
  ]);

  autoTable(pdf, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['NO', 'DESKRIPSI ITEM / JASA', 'QTY', 'HARGA SATUAN', 'JUMLAH']],
    body: tableRows,
    theme: 'striped',
    headStyles: {
      fillColor: COLORS.ink,
      textColor: COLORS.white,
      fontSize: 7.8,
      fontStyle: 'bold',
      cellPadding: 3.2,
    },
    bodyStyles: {
      textColor: COLORS.slate700,
      fontSize: 8.6,
      cellPadding: 3.2,
      lineColor: COLORS.slate200,
      lineWidth: 0.15,
    },
    alternateRowStyles: {
      fillColor: COLORS.slate50,
    },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      1: { cellWidth: 'auto', halign: 'left' },
      2: { cellWidth: 18, halign: 'center' },
      3: { cellWidth: 36, halign: 'right' },
      4: { cellWidth: 38, halign: 'right', fontStyle: 'bold', textColor: COLORS.ink },
    },
    didParseCell(data) {
      if (data.section === 'head') {
        if (data.column.index === 0 || data.column.index === 2) {
          data.cell.styles.halign = 'center';
        } else if (data.column.index >= 3) {
          data.cell.styles.halign = 'right';
        }
      }
    },
  });

  y = (pdf.lastAutoTable?.finalY || y + 30) + 8;

  // Ensure summary + bank box fits
  y = ensureSpace(pdf, y, 56);

  // Left: Bank info + Terbilang
  const leftBoxW = 92;
  let bankY = y;
  if (sender.bankName || sender.bankAccount) {
    pdf.setFillColor(...COLORS.slate50);
    pdf.setDrawColor(...COLORS.slate200);
    pdf.roundedRect(margin, bankY, leftBoxW, 25, 2, 2, 'FD');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.5);
    pdf.setTextColor(...COLORS.slate500);
    pdf.text('INFORMASI PEMBAYARAN', margin + 4, bankY + 5.5);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(...COLORS.ink);
    pdf.text(sender.bankName || 'Transfer Bank', margin + 4, bankY + 11.5);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.setTextColor(...COLORS.indigo);
    pdf.text(sender.bankAccount || '-', margin + 4, bankY + 16.5);

    if (sender.bankHolder) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(...COLORS.slate700);
      pdf.text(`a.n. ${sender.bankHolder}`, margin + 4, bankY + 21.3);
    }
    bankY += 29;
  }

  // Terbilang
  const terbilangBasis = totals.remainingDue > 0 ? totals.remainingDue : totals.grandTotal;
  const terbilangTitle = totals.remainingDue > 0 ? 'TERBILANG (SISA TAGIHAN)' : 'TERBILANG (TOTAL)';
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.2);
  pdf.setTextColor(...COLORS.slate500);
  pdf.text(terbilangTitle, margin, bankY + 3);
  pdf.setFont('helvetica', 'italic');
  pdf.setFontSize(8.2);
  pdf.setTextColor(...COLORS.slate700);
  const tbLines = pdf.splitTextToSize(`# ${terbilang(terbilangBasis)} #`, leftBoxW);
  pdf.text(tbLines, margin, bankY + 7.5);
  bankY += 8 + tbLines.length * 4;

  // Right: Financial summary
  const sumW = 78;
  const sumX = rightX - sumW;
  let sumY = y + 3;

  const drawSumRow = (label, value, opts = {}) => {
    pdf.setFont('helvetica', opts.bold ? 'bold' : 'normal');
    pdf.setFontSize(opts.size || 8.8);
    pdf.setTextColor(...(opts.labelColor || COLORS.slate700));
    pdf.text(label, sumX + 2, sumY);
    pdf.setTextColor(...(opts.valueColor || COLORS.ink));
    pdf.text(value, rightX - 2, sumY, { align: 'right' });
    sumY += opts.gap || 5.8;
  };

  drawSumRow('Subtotal', formatRupiah(totals.subtotal));
  if (totals.discountAmount > 0) {
    const discLabel =
      totals.discountType === 'percent' ? `Diskon (${totals.discountValue}%)` : 'Diskon';
    drawSumRow(discLabel, `- ${formatRupiah(totals.discountAmount)}`, {
      valueColor: COLORS.roseText,
    });
  }
  if (totals.taxEnabled) {
    drawSumRow(`PPN (${totals.taxRate}%)`, formatRupiah(totals.taxAmount));
  }

  pdf.setDrawColor(...COLORS.slate200);
  pdf.setLineWidth(0.3);
  pdf.line(sumX, sumY - 2, rightX, sumY - 2);
  sumY += 2.5;

  drawSumRow('Total Akhir', formatRupiah(totals.grandTotal), {
    bold: true,
    size: 10,
    labelColor: COLORS.ink,
    gap: 6.8,
  });

  if (totals.dpAmount > 0) {
    const dpLabel =
      totals.dpType === 'percent'
        ? `Uang Muka / DP (${totals.effectiveDpPercent}%)`
        : 'Uang Muka / DP';
    drawSumRow(dpLabel, `- ${formatRupiah(totals.dpAmount)}`, {
      valueColor: COLORS.emeraldText,
      gap: 6.5,
    });
  }

  const finalBoxBg = totals.status === 'PAID' ? COLORS.emeraldBg : COLORS.indigoSoft;
  const finalBoxText = totals.status === 'PAID' ? COLORS.emeraldText : COLORS.indigo;
  pdf.setFillColor(...finalBoxBg);
  pdf.roundedRect(sumX, sumY - 1.5, sumW, 10.5, 1.8, 1.8, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.8);
  pdf.setTextColor(...finalBoxText);
  pdf.text(totals.status === 'PAID' ? 'STATUS TAGIHAN' : 'SISA TAGIHAN', sumX + 3.5, sumY + 5);
  pdf.setFontSize(10.5);
  pdf.text(
    totals.status === 'PAID' ? 'LUNAS' : formatRupiah(totals.remainingDue),
    rightX - 3.5,
    sumY + 5,
    { align: 'right' }
  );
  sumY += 13;

  y = Math.max(bankY, sumY) + 6;
  y = ensureSpace(pdf, y, 42);

  // Notes (left) + Signature (right)
  if (doc.notes) {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.8);
    pdf.setTextColor(...COLORS.slate500);
    pdf.text('CATATAN / SYARAT PEMBAYARAN', margin, y + 3);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.2);
    pdf.setTextColor(...COLORS.slate700);
    const noteLines = pdf.splitTextToSize(doc.notes, 102);
    pdf.text(noteLines, margin, y + 7.5);
  }

  drawSignatureBlock(pdf, sender, doc, rightX, y + 2);
}

function renderKwitansiPDF(pdf, doc, totals) {
  const pageW = pdf.internal.pageSize.getWidth();
  const margin = 15;
  const contentW = pageW - margin * 2;
  const rightX = pageW - margin;
  const sender = doc.sender || {};

  // Accent bar
  pdf.setFillColor(...COLORS.indigo);
  pdf.rect(0, 0, pageW, 4, 'F');

  // Header
  drawBrandMark(pdf, sender, margin, 14, 14);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.setTextColor(...COLORS.ink);
  pdf.text(sender.businessName || 'Nama Usaha / Freelancer', margin + 18, 19.5);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.2);
  pdf.setTextColor(...COLORS.slate500);
  const contactLine = [sender.contact, sender.email].filter(Boolean).join('  •  ');
  let kwHeaderLeftY = 24.5;
  if (sender.address) {
    const addrLines = pdf.splitTextToSize(sender.address, 90);
    pdf.text(addrLines, margin + 18, kwHeaderLeftY);
    kwHeaderLeftY += addrLines.length * 3.8;
  }
  if (contactLine) {
    pdf.text(contactLine, margin + 18, kwHeaderLeftY);
    kwHeaderLeftY += 4;
  }

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(22);
  pdf.setTextColor(...COLORS.indigo);
  pdf.text('KWITANSI', rightX, 20.5, { align: 'right' });

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.setTextColor(...COLORS.slate700);
  pdf.text(`No. ${doc.invoiceNumber || '-'}`, rightX, 26.5, { align: 'right' });
  drawStatusPill(pdf, totals.statusLabel, totals.status, rightX, 29.5);

  let y = Math.max(41, kwHeaderLeftY + 7);
  pdf.setDrawColor(...COLORS.indigo);
  pdf.setLineWidth(0.7);
  pdf.line(margin, y, rightX, y);
  y += 8;

  // Classic receipt fields
  const labelW = 48;
  const valueX = margin + labelW + 4;
  const valueW = contentW - labelW - 4;

  // Telah diterima dari
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(...COLORS.slate500);
  pdf.text('Telah Diterima Dari', margin, y + 4);
  pdf.text(':', margin + labelW, y + 4);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.setTextColor(...COLORS.ink);
  pdf.text(doc.clientName || 'Nama Klien', valueX, y + 4);
  let rowY = y + 9;
  const clientMeta = [doc.clientContact, doc.clientAddress].filter(Boolean).join('  •  ');
  if (clientMeta) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.2);
    pdf.setTextColor(...COLORS.slate500);
    const metaLines = pdf.splitTextToSize(clientMeta, valueW);
    pdf.text(metaLines, valueX, rowY);
    rowY += metaLines.length * 4;
  }
  pdf.setDrawColor(...COLORS.slate200);
  pdf.setLineWidth(0.25);
  pdf.line(valueX, rowY + 1, rightX, rowY + 1);
  y = rowY + 6.5;

  // Uang Sejumlah (Terbilang band)
  const terbilangStr = `# ${terbilang(totals.paidAmountForReceipt)} #`;
  const tbLines = pdf.splitTextToSize(terbilangStr, valueW - 8);
  const tbHeight = Math.max(11, tbLines.length * 4.8 + 5);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(...COLORS.slate500);
  pdf.text('Uang Sejumlah', margin, y + tbHeight / 2 + 1.2);
  pdf.text(':', margin + labelW, y + tbHeight / 2 + 1.2);

  pdf.setFillColor(...COLORS.indigoSoft);
  pdf.setDrawColor(...COLORS.indigoBorder);
  pdf.roundedRect(valueX, y, valueW, tbHeight, 1.5, 1.5, 'FD');

  pdf.setFont('helvetica', 'bolditalic');
  pdf.setFontSize(9.8);
  pdf.setTextColor(...COLORS.indigo);
  pdf.text(tbLines, valueX + 4, y + 6.5);
  y += tbHeight + 7;

  // Untuk Pembayaran (ringkasan)
  const summaryDesc = (doc.items || [])
    .map((item) => `${item.name}${Number(item.qty) > 1 ? ` (${formatNumberID(item.qty)}x)` : ''}`)
    .filter(Boolean)
    .join(', ');
  const descLines = pdf.splitTextToSize(summaryDesc || 'Pembayaran jasa / produk', valueW);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(...COLORS.slate500);
  pdf.text('Untuk Pembayaran', margin, y + 3.5);
  pdf.text(':', margin + labelW, y + 3.5);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(...COLORS.ink);
  pdf.text(descLines, valueX, y + 3.5);
  y += Math.max(7, descLines.length * 4.5 + 3);
  pdf.setDrawColor(...COLORS.slate200);
  pdf.line(valueX, y, rightX, y);
  y += 6.5;

  // Tanggal & Metode pembayaran
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(...COLORS.slate500);
  pdf.text('Tanggal & Metode', margin, y + 3.5);
  pdf.text(':', margin + labelW, y + 3.5);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(...COLORS.slate700);
  const dateMethodText = `${formatDateID(doc.date, 'long')}${
    doc.paymentMethod ? `   •   ${doc.paymentMethod}` : ''
  }`;
  pdf.text(dateMethodText, valueX, y + 3.5);
  y += 11;

  // Rincian item table
  const tableRows = (doc.items || []).map((item, idx) => [
    String(idx + 1),
    item.name || '-',
    formatNumberID(item.qty),
    formatRupiah(item.unitPrice),
    formatRupiah(totals.itemTotals[idx] ?? 0),
  ]);

  autoTable(pdf, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['NO', 'RINCIAN PEMBAYARAN', 'QTY', 'HARGA SATUAN', 'JUMLAH']],
    body: tableRows,
    theme: 'striped',
    headStyles: {
      fillColor: COLORS.slate700,
      textColor: COLORS.white,
      fontSize: 7.6,
      fontStyle: 'bold',
      cellPadding: 2.8,
    },
    bodyStyles: {
      textColor: COLORS.slate700,
      fontSize: 8.5,
      cellPadding: 2.8,
    },
    alternateRowStyles: {
      fillColor: COLORS.slate50,
    },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      1: { cellWidth: 'auto', halign: 'left' },
      2: { cellWidth: 18, halign: 'center' },
      3: { cellWidth: 36, halign: 'right' },
      4: { cellWidth: 38, halign: 'right', fontStyle: 'bold', textColor: COLORS.ink },
    },
    didParseCell(data) {
      if (data.section === 'head') {
        if (data.column.index === 0 || data.column.index === 2) {
          data.cell.styles.halign = 'center';
        } else if (data.column.index >= 3) {
          data.cell.styles.halign = 'right';
        }
      }
    },
  });

  y = (pdf.lastAutoTable?.finalY || y + 25) + 8;
  y = ensureSpace(pdf, y, 52);

  // Prominent nominal box (left) + summary breakdown (right)
  const boxW = 86;
  pdf.setFillColor(...COLORS.ink);
  pdf.roundedRect(margin, y, boxW, 20, 2, 2, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(...COLORS.slate400);
  pdf.text(
    totals.status === 'PARTIAL' ? 'JUMLAH DP DITERIMA' : 'TOTAL DITERIMA',
    margin + 5,
    y + 6.5
  );
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(15);
  pdf.setTextColor(...COLORS.white);
  pdf.text(formatRupiah(totals.paidAmountForReceipt), margin + 5, y + 14.8);

  if (totals.remainingDue > 0) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.2);
    pdf.setTextColor(...COLORS.amberText);
    pdf.text(`Sisa pelunasan: ${formatRupiah(totals.remainingDue)}`, margin + 1, y + 26);
  }

  // Right summary breakdown
  const sumW = 78;
  const sumX = rightX - sumW;
  let sumY = y + 4;
  const drawRow = (label, value, color = COLORS.ink, bold = false) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(8.6);
    pdf.setTextColor(...COLORS.slate500);
    pdf.text(label, sumX + 2, sumY);
    pdf.setTextColor(...color);
    pdf.text(value, rightX - 2, sumY, { align: 'right' });
    sumY += 5.5;
  };

  drawRow('Subtotal', formatRupiah(totals.subtotal));
  if (totals.discountAmount > 0) {
    drawRow(
      totals.discountType === 'percent' ? `Diskon (${totals.discountValue}%)` : 'Diskon',
      `- ${formatRupiah(totals.discountAmount)}`,
      COLORS.roseText
    );
  }
  if (totals.taxEnabled) {
    drawRow(`PPN (${totals.taxRate}%)`, formatRupiah(totals.taxAmount));
  }
  drawRow('Total Tagihan', formatRupiah(totals.grandTotal), COLORS.ink, true);
  if (totals.status === 'PARTIAL') {
    drawRow('Dibayar (DP)', formatRupiah(totals.paidAmountForReceipt), COLORS.emeraldText, true);
    drawRow('Sisa Tagihan', formatRupiah(totals.remainingDue), COLORS.amberText, true);
  }

  y = Math.max(y + 32, sumY + 8);
  y = ensureSpace(pdf, y, 42);

  if (doc.notes) {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.6);
    pdf.setTextColor(...COLORS.slate500);
    pdf.text('CATATAN', margin, y + 3);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.2);
    pdf.setTextColor(...COLORS.slate700);
    pdf.text(pdf.splitTextToSize(doc.notes, 102), margin, y + 7.5);
  }

  drawSignatureBlock(pdf, sender, doc, rightX, y + 2);
}

export function exportToPDF(doc, totals) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  if (doc.docType === 'KWITANSI') {
    renderKwitansiPDF(pdf, doc, totals);
  } else {
    renderInvoicePDF(pdf, doc, totals);
  }
  addPageFooters(pdf, doc);
  const filename = `${getBaseFilename(doc)}.pdf`;
  pdf.save(filename);
  return filename;
}

function buildExportRows(doc, totals) {
  const sender = doc.sender || {};
  const isKwitansi = doc.docType === 'KWITANSI';
  const terbilangValue = isKwitansi
    ? totals.paidAmountForReceipt
    : totals.remainingDue > 0
      ? totals.remainingDue
      : totals.grandTotal;

  const rows = [
    [isKwitansi ? 'KWITANSI PEMBAYARAN' : 'INVOICE TAGIHAN', '', '', '', ''],
    ['Nomor Dokumen', doc.invoiceNumber || '-', '', 'Status', totals.statusLabel],
    ['Tanggal Terbit', doc.date || '-', '', isKwitansi ? 'Metode Bayar' : 'Jatuh Tempo', isKwitansi ? doc.paymentMethod || '-' : doc.dueDate || '-'],
    [],
    ['PENGIRIM', '', '', 'KLIEN', ''],
    ['Nama Usaha', sender.businessName || '-', '', 'Nama Klien', doc.clientName || '-'],
    ['Kontak', sender.contact || '-', '', 'Kontak', doc.clientContact || '-'],
    ['Email', sender.email || '-', '', 'Alamat', doc.clientAddress || '-'],
    ['Alamat', sender.address || '-', '', 'Metode Bayar', doc.paymentMethod || '-'],
    ['Rekening Bank', [sender.bankName, sender.bankAccount, sender.bankHolder ? `a.n. ${sender.bankHolder}` : ''].filter(Boolean).join(' - ') || '-', '', '', ''],
    [],
    ['No', 'Deskripsi Item / Jasa', 'Qty', 'Harga Satuan (Rp)', 'Jumlah (Rp)'],
  ];

  (doc.items || []).forEach((item, idx) => {
    rows.push([
      idx + 1,
      item.name || '-',
      Number(item.qty) || 0,
      Number(item.unitPrice) || 0,
      totals.itemTotals[idx] ?? 0,
    ]);
  });

  rows.push([]);
  rows.push(['', '', '', 'Subtotal (Rp)', totals.subtotal]);
  if (totals.discountAmount > 0) {
    rows.push([
      '',
      '',
      '',
      totals.discountType === 'percent' ? `Diskon (${totals.discountValue}%)` : 'Diskon (Rp)',
      -totals.discountAmount,
    ]);
  }
  if (totals.taxEnabled) {
    rows.push(['', '', '', `PPN (${totals.taxRate}%)`, totals.taxAmount]);
  }
  rows.push(['', '', '', 'Total Akhir (Rp)', totals.grandTotal]);
  if (totals.dpAmount > 0) {
    rows.push([
      '',
      '',
      '',
      totals.dpType === 'percent' ? `Uang Muka / DP (${totals.effectiveDpPercent}%)` : 'Uang Muka / DP (Rp)',
      totals.dpAmount,
    ]);
  }
  if (isKwitansi) {
    rows.push(['', '', '', 'Jumlah Diterima (Rp)', totals.paidAmountForReceipt]);
  }
  rows.push(['', '', '', 'Sisa Tagihan (Rp)', totals.remainingDue]);
  rows.push(['Terbilang', terbilang(terbilangValue), '', '', '']);
  if (doc.notes) {
    rows.push(['Catatan', doc.notes, '', '', '']);
  }

  return rows;
}

export function exportToExcel(doc, totals) {
  const rows = buildExportRows(doc, totals);
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 16 }, { wch: 38 }, { wch: 10 }, { wch: 24 }, { wch: 22 }];

  const wb = XLSX.utils.book_new();
  const sheetName = doc.docType === 'KWITANSI' ? 'Kwitansi' : 'Invoice';
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  const filename = `${getBaseFilename(doc)}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}

function neutralizeCsvCell(value) {
  if (typeof value !== 'string') return value;
  // Mencegah formula injection di spreadsheet (Excel/Sheets)
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

export function exportToCSV(doc, totals) {
  const rows = buildExportRows(doc, totals).map((row) =>
    row.map((cell) => neutralizeCsvCell(cell))
  );
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const csvContent = '\uFEFF' + XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const filename = `${getBaseFilename(doc)}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

export function buildWhatsAppMessage(doc, totals) {
  const sender = doc.sender || {};
  const isKwitansi = doc.docType === 'KWITANSI';
  const lines = [];

  lines.push(`Halo *${doc.clientName || 'Klien'}*,`);
  lines.push('');

  if (isKwitansi) {
    lines.push(
      `Terima kasih atas pembayarannya. Berikut ringkasan *Kwitansi #${doc.invoiceNumber}* (${totals.statusLabel}):`
    );
  } else {
    lines.push(
      `Berikut ringkasan *Invoice #${doc.invoiceNumber}* dari *${sender.businessName || 'Kami'}*:`
    );
  }

  lines.push('');
  (doc.items || []).forEach((item, idx) => {
    lines.push(
      `${idx + 1}. ${item.name} (${formatNumberID(item.qty)}x) - ${formatRupiah(
        totals.itemTotals[idx] ?? 0
      )}`
    );
  });

  lines.push('');
  if (totals.discountAmount > 0) {
    lines.push(`Diskon: -${formatRupiah(totals.discountAmount)}`);
  }
  if (totals.taxEnabled) {
    lines.push(`PPN (${totals.taxRate}%): ${formatRupiah(totals.taxAmount)}`);
  }
  lines.push(`*Total Akhir: ${formatRupiah(totals.grandTotal)}*`);

  if (isKwitansi) {
    lines.push(`*Jumlah Diterima: ${formatRupiah(totals.paidAmountForReceipt)}*`);
    if (totals.remainingDue > 0) {
      lines.push(`Sisa Pelunasan: ${formatRupiah(totals.remainingDue)}`);
    }
  } else {
    if (totals.dpAmount > 0) {
      lines.push(`Uang Muka / DP: ${formatRupiah(totals.dpAmount)}`);
    }
    if (totals.status === 'PAID') {
      lines.push(`Status: *LUNAS*`);
    } else {
      lines.push(`*Sisa Tagihan: ${formatRupiah(totals.remainingDue)}*`);
      lines.push(`Jatuh Tempo: ${formatDateID(doc.dueDate, 'long')}`);
    }
    if (sender.bankName || sender.bankAccount) {
      lines.push('');
      lines.push(
        `Pembayaran ke: *${sender.bankName || 'Bank'} ${sender.bankAccount || ''}*${
          sender.bankHolder ? ` a.n. ${sender.bankHolder}` : ''
        }`
      );
    }
  }

  lines.push('');
  lines.push(`Terima kasih,`);
  lines.push(sender.businessName || '');
  return lines.join('\n').trim();
}
