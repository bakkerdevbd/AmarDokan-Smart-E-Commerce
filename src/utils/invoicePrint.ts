import { Language, Order, StoreSettings } from '../types/ecommerce';
import { resolveVariantGroupLabel, translateOrderStatus, translateVariantValue } from './localization';

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getPrintableInvoiceStyles(): string {
  return `
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    .amardokan-sheet {
      max-width: 820px;
      margin: 0 auto;
      font-family: 'Plus Jakarta Sans', 'Hind Siliguri', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      color: #0f172a;
      background: #ffffff;
      padding: 20px;
      font-size: 13px;
      line-height: 1.5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .amardokan-sheet .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; padding-bottom: 18px; border-bottom: 2px solid #e2e8f0; }
    .amardokan-sheet .brand { display: flex; align-items: center; gap: 12px; }
    .amardokan-sheet .brand h1 { margin: 0; font-size: 22px; font-weight: 800; color: #0f172a; }
    .amardokan-sheet .brand p { margin: 2px 0 0; font-size: 12px; color: #64748b; }
    .amardokan-sheet .meta-info { margin-top: 10px; font-size: 11px; color: #475569; }
    .amardokan-sheet .meta-info div { margin-top: 2px; }
    .amardokan-sheet .inv-box { text-align: right; }
    .amardokan-sheet .inv-badge { display: inline-block; padding: 5px 12px; background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; border-radius: 8px; font-weight: 800; font-family: monospace; font-size: 14px; }
    .amardokan-sheet .status-stamp { display: inline-block; margin-top: 8px; padding: 4px 10px; border-radius: 6px; font-weight: 800; font-size: 11px; border: 2px solid; text-transform: uppercase; letter-spacing: 0.05em; }
    .amardokan-sheet .status-paid { background: #dcfce7; color: #166534; border-color: #16a34a; }
    .amardokan-sheet .status-cod { background: #fef3c7; color: #92400e; border-color: #d97706; }
    .amardokan-sheet .cards { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 18px; padding: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; font-size: 12px; }
    .amardokan-sheet .card-label { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.05em; margin-bottom: 4px; }
    .amardokan-sheet table { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: 12px; border: 1px solid #e2e8f0; }
    .amardokan-sheet th { background: #f1f5f9; color: #334155; text-align: left; padding: 10px; font-size: 11px; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; }
    .amardokan-sheet td { padding: 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    .amardokan-sheet .summary-row { display: flex; justify-content: space-between; gap: 24px; margin-top: 20px; }
    .amardokan-sheet .verification { flex: 1; padding: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; font-size: 11px; color: #475569; }
    .amardokan-sheet .totals { width: 300px; }
    .amardokan-sheet .total-line { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f1f5f9; font-size: 12px; }
    .amardokan-sheet .grand-total { display: flex; justify-content: space-between; padding: 10px 0 0; margin-top: 4px; border-top: 2px solid #0f172a; font-size: 16px; font-weight: 900; color: #059669; }
    .amardokan-sheet .terms { margin-top: 24px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; }
    .amardokan-sheet .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 48px; text-align: center; font-size: 12px; color: #475569; }
    .amardokan-sheet .sig-line { width: 180px; border-top: 1px solid #94a3b8; margin: 0 auto 6px; }
  `;
}

export function buildPrintableInvoiceBodyHtml(
  order: Order,
  storeSettings: StoreSettings | null,
  lang: Language
): string {
  const isBn = lang === 'bn';
  const storeName = isBn
    ? (storeSettings?.storeNameBn || storeSettings?.senderName || 'আমারদোকান (AmarDokan)')
    : (storeSettings?.storeNameEn || storeSettings?.senderName || 'AmarDokan Online Store');
  const storeSlogan = isBn
    ? (storeSettings?.storeSloganBn || 'বাংলাদেশের বিশ্বস্ত প্রিমিয়াম অনলাইন শপ')
    : (storeSettings?.storeSloganEn || 'Trusted Premium Online Store in Bangladesh');
  const supportPhone = storeSettings?.supportPhone || '09612-000000';
  const isPaid = order.paymentStatus === 'paid' || order.paymentStatus === 'verified';

  const orderDate = new Date(order.createdAt || Date.now()).toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const orderTime = new Date(order.createdAt || Date.now()).toLocaleTimeString(isBn ? 'bn-BD' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const safeItems = Array.isArray(order.items) ? order.items : [];
  const rowsHtml = safeItems
    .map((item, idx) => {
      const product = item?.product;
      const effectivePrice = Number(item?.unitPrice ?? product?.price ?? 0);
      const quantity = Math.max(1, Number(item?.quantity ?? 1));
      const lineTotal = effectivePrice * quantity;
      const name = product?.name?.[lang] || product?.name?.en || product?.name?.bn || 'Product';
      const colorLabel = item?.selectedColor ? translateVariantValue(item.selectedColor, lang, 'color') : '';
      const sizeLabel = item?.selectedSize ? translateVariantValue(item.selectedSize, lang, 'size') : '';
      const opt1Title = resolveVariantGroupLabel(product?.option1Label, 'কালার', 'Color', lang);
      const opt2Title = resolveVariantGroupLabel(product?.option2Label, 'সাইজ', 'Size', lang);
      const sku = item?.selectedVariant?.sku || product?.sku || 'N/A';
      const variantBits = [
        `SKU: ${escapeHtml(sku)}`,
        colorLabel ? `${escapeHtml(opt1Title)}: ${escapeHtml(colorLabel)}` : '',
        sizeLabel ? `${escapeHtml(opt2Title)}: ${escapeHtml(sizeLabel)}` : '',
      ]
        .filter(Boolean)
        .join(' • ');

      const customImgCount =
        (item?.customization?.mainImage ? 1 : 0) +
        (Array.isArray(item?.customization?.extraImages) ? item.customization!.extraImages.length : 0);
      const customNote = item?.customization?.noteText ? item.customization.noteText.trim() : '';
      const customHtml =
        customImgCount > 0 || customNote
          ? `<div style="font-size:10px;color:#047857;margin-top:3px;">${
              customImgCount > 0
                ? `${isBn ? 'কাস্টম ছবি যুক্ত' : 'Custom photos attached'}: ${customImgCount}`
                : ''
            }${customImgCount > 0 && customNote ? ' • ' : ''}${
              customNote ? `${isBn ? 'নোট' : 'Note'}: ${escapeHtml(customNote)}` : ''
            }</div>`
          : '';

      return `
        <tr>
          <td style="text-align:center;color:#64748b;">${idx + 1}</td>
          <td>
            <div style="font-weight:700;color:#0f172a;">${escapeHtml(name)}</div>
            <div style="font-size:11px;color:#64748b;margin-top:2px;">${variantBits}</div>
            ${customHtml}
          </td>
          <td style="text-align:right;font-family:monospace;">৳${effectivePrice.toLocaleString()}</td>
          <td style="text-align:center;font-weight:700;">${quantity}</td>
          <td style="text-align:right;font-weight:700;font-family:monospace;">৳${lineTotal.toLocaleString()}</td>
        </tr>
      `;
    })
    .join('');

  const logoHtml = storeSettings?.logoUrl
    ? `<img data-invoice-logo="true" src="${escapeHtml(storeSettings.logoUrl)}" alt="Logo" style="width:44px;height:44px;border-radius:10px;object-fit:cover;border:1px solid #e2e8f0;" />`
    : `<div style="width:44px;height:44px;border-radius:10px;background:#059669;color:#ffffff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px;">${isBn ? 'অ' : 'A'}</div>`;

  const subtotal = Number(order.subtotal ?? 0);
  const shippingFee = Number(order.shippingFee ?? 0);
  const discount = Number(order.discount ?? 0);
  const total = Number(order.total ?? subtotal + shippingFee - discount);

  return `
  <style>${getPrintableInvoiceStyles()}</style>
  <div class="sheet amardokan-sheet">
    <div class="header">
      <div>
        <div class="brand">
          ${logoHtml}
          <div>
            <h1>${escapeHtml(storeName)}</h1>
            <p>${escapeHtml(storeSlogan)}</p>
          </div>
        </div>
        <div class="meta-info">
          <div>${isBn ? 'বাড়ি ১২, রোড ৭, ধানমন্ডি, ঢাকা - ১২০৫, বাংলাদেশ' : 'House 12, Road 7, Dhanmondi, Dhaka - 1205, Bangladesh'}</div>
          <div>${isBn ? 'হেল্পলাইন' : 'Helpline'}: <strong>${escapeHtml(supportPhone)}</strong></div>
          <div>${isBn ? 'ইমেইল' : 'Email'}: billing@amardokan.com</div>
        </div>
      </div>

      <div class="inv-box">
        <div class="inv-badge">INVOICE #${escapeHtml(order.orderNumber)}</div>
        <div style="margin-top:6px;font-size:12px;color:#475569;">
          ${isBn ? 'তারিখ' : 'Date'}: <strong>${escapeHtml(orderDate)}</strong> | ${isBn ? 'সময়' : 'Time'}: ${escapeHtml(orderTime)}
        </div>
        <div>
          <span class="status-stamp ${isPaid ? 'status-paid' : 'status-cod'}">
            ${isPaid ? (isBn ? 'PAID (পরিশোধিত)' : 'PAID') : (isBn ? 'CASH ON DELIVERY (বাকি)' : 'CASH ON DELIVERY (PENDING)')}
          </span>
        </div>
      </div>
    </div>

    <div class="cards">
      <div>
        <div class="card-label">${isBn ? 'বিলিং ও গ্রাহক তথ্য (Bill To)' : 'Bill To (Customer Info)'}</div>
        <div style="font-weight:800;font-size:14px;color:#0f172a;">${escapeHtml(order.customerName)}</div>
        <div style="font-family:monospace;margin-top:2px;">${escapeHtml(order.customerPhone)}</div>
        <div style="color:#64748b;">${escapeHtml(order.customerEmail)}</div>
      </div>
      <div style="text-align:right;">
        <div class="card-label">${isBn ? 'ডেলিভারি ঠিকানা ও মেথড (Ship To)' : 'Ship To & Payment Method'}</div>
        <div style="font-weight:600;color:#0f172a;">${escapeHtml(order.shippingAddress)}</div>
        <div style="color:#64748b;margin-top:2px;">${isBn ? 'জেলা' : 'District'}: ${escapeHtml(order.district)}</div>
        <div style="margin-top:4px;font-family:monospace;font-size:11px;">
          ${isBn ? 'পেমেন্ট মেথড' : 'Method'}: <strong style="text-transform:uppercase;color:#059669;">${escapeHtml(order.paymentMethod)}</strong>
          ${order.transactionId ? ` | TrxID: ${escapeHtml(order.transactionId)}` : ''}
        </div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:44px;text-align:center;">#</th>
          <th>${isBn ? 'পণ্যের বিবরণ (Item Description)' : 'Item Description'}</th>
          <th style="text-align:right;">${isBn ? 'একক মূল্য' : 'Unit Price'}</th>
          <th style="text-align:center;">${isBn ? 'পরিমাণ' : 'Qty'}</th>
          <th style="text-align:right;">${isBn ? 'মোট টাকা' : 'Total'}</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="summary-row">
      <div class="verification">
        <div style="font-weight:800;color:#0f172a;margin-bottom:6px;">
          ${isBn ? 'পেমেন্ট সিকিউরিটি ও ভেরিফিকেশন তথ্য' : 'Payment Security & Verification'}
        </div>
        <div style="font-family:monospace;">
          <div>${isBn ? 'পেমেন্ট চ্যানেল' : 'Payment Channel'}: <strong style="text-transform:uppercase;">${escapeHtml(order.paymentMethod)}</strong></div>
          ${order.transactionId ? `<div>Transaction ID: <strong style="color:#059669;">${escapeHtml(order.transactionId)}</strong></div>` : ''}
          <div>${isBn ? 'অর্ডার স্ট্যাটাস' : 'Order Status'}: <strong>${escapeHtml(translateOrderStatus(order.orderStatus, lang))}</strong></div>
        </div>
      </div>

      <div class="totals">
        <div class="total-line">
          <span style="color:#64748b;">${isBn ? 'সাবটোটাল (Subtotal):' : 'Subtotal:'}</span>
          <span style="font-family:monospace;font-weight:600;">৳${subtotal.toLocaleString()}</span>
        </div>
        <div class="total-line">
          <span style="color:#64748b;">${isBn ? 'ডেলিভারি চার্জ (Shipping):' : 'Shipping Fee:'}</span>
          <span style="font-family:monospace;font-weight:600;">৳${shippingFee.toLocaleString()}</span>
        </div>
        ${discount > 0 ? `
        <div class="total-line" style="color:#059669;">
          <span>${isBn ? 'ডিসকাউন্ট (Discount):' : 'Discount:'}</span>
          <span style="font-family:monospace;font-weight:600;">-৳${discount.toLocaleString()}</span>
        </div>` : ''}
        <div class="grand-total">
          <span>${isBn ? 'সর্বমোট (Grand Total):' : 'Grand Total:'}</span>
          <span style="font-family:monospace;">৳${total.toLocaleString()}</span>
        </div>
      </div>
    </div>

    <div class="terms">
      <strong style="color:#334155;">${isBn ? 'শর্তাবলী ও রিটার্ন পলিসি:' : 'Terms & Return Policy:'}</strong><br />
      ${isBn
        ? '১. ডেলিভারি ম্যানের উপস্থিতিতে পণ্য যাচাই করে রিসিভ করুন। ২. কোনো ত্রুটি থাকলে রিসিভের ৭ দিনের মধ্যে অরিজিনাল ইনভয়েস সহ যোগাযোগ করলে সম্পূর্ণ বিনামূল্যে পরিবর্তন সুবিধা পাবেন। ৩. এটি একটি কম্পিউটার জেনারেটেড অফিশিয়াল ইনভয়েস।'
        : '1. Please inspect the product in the presence of the delivery agent. 2. Defective items are eligible for a free replacement within 7 days with the original invoice. 3. This is a computer-generated official invoice.'}
    </div>

    <div class="signatures">
      <div>
        <div class="sig-line"></div>
        <span>${isBn ? 'গ্রাহকের স্বাক্ষর (Customer)' : 'Customer Signature'}</span>
      </div>
      <div>
        <div class="sig-line"></div>
        <strong style="color:#065f46;">${isBn ? 'কর্তৃপক্ষের স্বাক্ষর ও সিল (Authorized Seal)' : 'Authorized Signature & Seal'}</strong>
      </div>
    </div>
  </div>`;
}

export function buildPrintableInvoiceHtml(
  order: Order,
  storeSettings: StoreSettings | null,
  lang: Language
): string {
  const isBn = lang === 'bn';
  const storeName = isBn
    ? (storeSettings?.storeNameBn || storeSettings?.senderName || 'আমারদোকান (AmarDokan)')
    : (storeSettings?.storeNameEn || storeSettings?.senderName || 'AmarDokan Online Store');

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <title>Invoice #${escapeHtml(order.orderNumber)} - ${escapeHtml(storeName)}</title>
  <style>
    body { margin: 0; padding: 24px; background: #ffffff; color: #0f172a; }
  </style>
</head>
<body>
  ${buildPrintableInvoiceBodyHtml(order, storeSettings, lang)}
</body>
</html>`;
}

let activePrintCleanup: (() => void) | null = null;

export function cleanupInvoicePrint(): void {
  if (activePrintCleanup) {
    activePrintCleanup();
  }
}

async function prepareImagesForCanvasCapture(container: HTMLElement, storeName: string): Promise<void> {
  const imgs = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async img => {
      const src = img.getAttribute('src') || '';
      if (!src || src.startsWith('data:')) return;
      try {
        const res = await fetch(src, { mode: 'cors' });
        if (!res.ok) throw new Error('Image fetch failed');
        const blob = await res.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('FileReader failed'));
          reader.readAsDataURL(blob);
        });
        if (dataUrl) {
          img.setAttribute('src', dataUrl);
          return;
        }
      } catch {
        // External image blocked by CORS or unavailable — replace with clean monogram box so canvas export never taints
      }
      const badge = document.createElement('div');
      badge.style.cssText =
        'width:44px;height:44px;border-radius:10px;background:#059669;color:#ffffff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px;flex-shrink:0;';
      badge.textContent = (storeName || 'A').trim().charAt(0).toUpperCase();
      img.replaceWith(badge);
    })
  );
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function buildFallbackVectorPdf(
  order: Order,
  storeSettings: StoreSettings | null,
  lang: Language
): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const storeName =
    storeSettings?.storeNameEn || storeSettings?.senderName || 'AmarDokan Online Store';
  const supportPhone = storeSettings?.supportPhone || '09612-000000';

  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(storeName, 14, 20);

  doc.setFontSize(11);
  doc.setTextColor(5, 150, 105);
  doc.text(`INVOICE #${order.orderNumber}`, 196, 20, { align: 'right' });

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Helpline: ${supportPhone} | Email: billing@amardokan.com`, 14, 27);
  doc.text(`Date: ${new Date(order.createdAt || Date.now()).toLocaleDateString('en-US')}`, 196, 27, {
    align: 'right',
  });

  doc.setDrawColor(226, 232, 240);
  doc.line(14, 32, 196, 32);

  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`Bill To: ${order.customerName}`, 14, 40);
  doc.setFontSize(9);
  doc.text(`Phone: ${order.customerPhone} | Email: ${order.customerEmail}`, 14, 46);
  doc.text(`Ship To: ${order.shippingAddress} (${order.district})`, 14, 52);
  doc.text(
    `Payment: ${String(order.paymentMethod || '').toUpperCase()} (${String(order.paymentStatus || 'pending').toUpperCase()})`,
    14,
    58
  );

  let y = 70;
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y - 5, 182, 8, 'F');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text('#', 16, y);
  doc.text('Item', 24, y);
  doc.text('Qty', 142, y, { align: 'right' });
  doc.text('Unit', 168, y, { align: 'right' });
  doc.text('Total', 194, y, { align: 'right' });
  y += 8;

  const safeItems = Array.isArray(order.items) ? order.items : [];
  safeItems.forEach((item, idx) => {
    const product = item?.product;
    const price = Number(item?.unitPrice ?? product?.price ?? 0);
    const qty = Math.max(1, Number(item?.quantity ?? 1));
    const title = product?.name?.en || product?.name?.[lang] || 'Product';
    doc.setTextColor(15, 23, 42);
    doc.text(String(idx + 1), 16, y);
    doc.text(String(title).slice(0, 58), 24, y);
    doc.text(String(qty), 142, y, { align: 'right' });
    doc.text(`BDT ${price.toLocaleString()}`, 168, y, { align: 'right' });
    doc.text(`BDT ${(price * qty).toLocaleString()}`, 194, y, { align: 'right' });
    y += 7;
    if (y > 265) {
      doc.addPage();
      y = 20;
    }
  });

  y += 6;
  doc.line(130, y - 3, 196, y - 3);
  doc.text(`Subtotal: BDT ${Number(order.subtotal ?? 0).toLocaleString()}`, 194, y + 3, { align: 'right' });
  doc.text(`Shipping: BDT ${Number(order.shippingFee ?? 0).toLocaleString()}`, 194, y + 9, { align: 'right' });
  doc.setFontSize(11);
  doc.setTextColor(5, 150, 105);
  doc.text(`Grand Total: BDT ${Number(order.total ?? 0).toLocaleString()}`, 194, y + 17, { align: 'right' });

  return doc.output('blob');
}

/**
 * Generates and downloads a real, self-contained A4 PDF invoice (`Invoice-<orderNumber>.pdf`).
 * Uses an off-screen pure-hex HTML sheet rendered via html2canvas-pro + jsPDF for crisp
 * Bengali & English typography, with a built-in jsPDF vector fallback.
 */
export async function downloadInvoicePdf(
  order: Order,
  storeSettings: StoreSettings | null,
  lang: Language
): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const filename = `Invoice-${order.orderNumber || 'Receipt'}.pdf`;

  let wrapper: HTMLDivElement | null = null;
  try {
    const [{ jsPDF }, html2canvasModule] = await Promise.all([
      import('jspdf'),
      import('html2canvas-pro'),
    ]);
    const html2canvas = html2canvasModule.default;

    wrapper = document.createElement('div');
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.style.cssText =
      'position:fixed;left:-10000px;top:0;width:820px;background:#ffffff;color:#0f172a;z-index:-1;pointer-events:none;';
    wrapper.innerHTML = buildPrintableInvoiceBodyHtml(order, storeSettings, lang);
    document.body.appendChild(wrapper);

    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => undefined);
    }
    const storeName =
      storeSettings?.storeNameEn || storeSettings?.storeNameBn || storeSettings?.senderName || 'AmarDokan';
    await prepareImagesForCanvasCapture(wrapper, storeName);

    const sheetEl = (wrapper.querySelector('.amardokan-sheet') as HTMLElement) || wrapper;
    const canvas = await html2canvas(sheetEl, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: 820,
    });

    const imgData = canvas.toDataURL('image/png');
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 8;
    const contentWidth = pageWidth - margin * 2;
    const renderedHeight = (canvas.height * contentWidth) / canvas.width;
    const printableHeight = pageHeight - margin * 2;

    let remainingHeight = renderedHeight;
    let positionY = margin;

    doc.addImage(imgData, 'PNG', margin, positionY, contentWidth, renderedHeight, undefined, 'FAST');
    remainingHeight -= printableHeight;

    while (remainingHeight > 0.5) {
      positionY -= printableHeight;
      doc.addPage();
      doc.addImage(imgData, 'PNG', margin, positionY, contentWidth, renderedHeight, undefined, 'FAST');
      remainingHeight -= printableHeight;
    }

    const pdfBlob = doc.output('blob');
    triggerBlobDownload(pdfBlob, filename);
    return true;
  } catch {
    try {
      const fallbackBlob = await buildFallbackVectorPdf(order, storeSettings, lang);
      triggerBlobDownload(fallbackBlob, filename);
      return true;
    } catch {
      return false;
    }
  } finally {
    if (wrapper && wrapper.parentNode) {
      wrapper.parentNode.removeChild(wrapper);
    }
  }
}

/**
 * Prepares the hidden #amardokan-print-root sheet without forcing print yet,
 * so keyboard shortcuts (Ctrl+P / Cmd+P) also print a clean A4 invoice.
 */
export function prepareInvoicePrintSheet(
  order: Order,
  storeSettings: StoreSettings | null,
  lang: Language
): void {
  if (typeof document === 'undefined') return;
  let printRoot = document.getElementById('amardokan-print-root');
  if (!printRoot) {
    printRoot = document.createElement('div');
    printRoot.id = 'amardokan-print-root';
    document.body.appendChild(printRoot);
  }
  printRoot.innerHTML = buildPrintableInvoiceBodyHtml(order, storeSettings, lang);
}

/**
 * Prints the invoice cleanly using a synchronous main-window #amardokan-print-root
 * portal + @media print isolation so user gesture activation is preserved and
 * the native browser Print dialog opens directly without triggering a PDF download.
 */
export function printInvoiceDocument(
  order: Order,
  storeSettings: StoreSettings | null,
  lang: Language
): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;

  cleanupInvoicePrint();
  prepareInvoicePrintSheet(order, storeSettings, lang);

  const printRoot = document.getElementById('amardokan-print-root');
  document.body.classList.add('printing-invoice');
  if (printRoot) {
    // Force synchronous layout flush before window.print()
    void printRoot.offsetHeight;
  }

  const previousTitle = document.title;
  document.title = `Invoice-${order.orderNumber}`;

  let cleaned = false;
  let safetyTimer: ReturnType<typeof setTimeout> | null = null;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (safetyTimer) clearTimeout(safetyTimer);
    document.body.classList.remove('printing-invoice');
    document.title = previousTitle;
    window.removeEventListener('afterprint', cleanup);
    if (activePrintCleanup === cleanup) {
      activePrintCleanup = null;
    }
  };

  activePrintCleanup = cleanup;
  window.addEventListener('afterprint', cleanup);
  safetyTimer = setTimeout(cleanup, 60000);

  try {
    window.print();
    return true;
  } catch {
    cleanup();
    return false;
  }
}

/**
 * Triggers a direct PDF invoice download (`Invoice-<orderNumber>.pdf`).
 */
export async function downloadInvoiceFile(
  order: Order,
  storeSettings: StoreSettings | null,
  lang: Language
): Promise<boolean> {
  return downloadInvoicePdf(order, storeSettings, lang);
}
