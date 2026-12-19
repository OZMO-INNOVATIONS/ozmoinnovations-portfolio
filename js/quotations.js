// ==========================================================================
// OZMO INNOVATIONS — CLIENT QUOTATION & PDF PROPOSAL GENERATOR
// Shared module for both Admin & Staff / BDE teams.
// Generates downloadable branded PDFs with OZMO Logo, hello@ozmoinnovations.com,
// and +91 7012160065.
// ==========================================================================

import { OZMO_CONTACT, PROJECT_CATEGORIES } from './config.js';
import { requireSupabaseClient } from './supabase-client.js';
import {
  confirmDialog,
  escapeHtml,
  formatDate,
  refreshIcons,
  showToast,
} from './components.js';

export const QUOTATION_PRESETS = {
  website: {
    label: 'Business Website',
    project_type: 'Website Development',
    project_title: 'Custom Brand & Business Website',
    timeline: '2 – 3 Weeks',
    items: [
      { title: 'UI/UX Design & Brand Layout', description: 'Responsive modern interface across desktop, tablet, and mobile', qty: 1, unit_price: 12000 },
      { title: 'Frontend & Interactive Development', description: 'High-speed pages, inquiry/WhatsApp lead capture, animations', qty: 1, unit_price: 18000 },
      { title: 'Technical SEO, SSL & Deployment', description: 'Domain setup, analytics integration, and launch checklist', qty: 1, unit_price: 5000 },
    ],
  },
  ecommerce: {
    label: 'Boutique / E-Commerce',
    project_type: 'Shopify / E-commerce',
    project_title: 'Custom E-Commerce & Storefront Platform',
    timeline: '4 – 5 Weeks',
    items: [
      { title: 'Storefront UI & Lookbook Design', description: 'Editorial product cards, filters, wishlist, and cart experience', qty: 1, unit_price: 18000 },
      { title: 'Catalog, Checkout & Payment Gateway', description: 'Order management, Razorpay/Stripe/COD & WhatsApp order alerts', qty: 1, unit_price: 32000 },
      { title: 'Admin Training & Launch', description: 'Inventory onboarding, SEO setup, and 30 days support', qty: 1, unit_price: 6000 },
    ],
  },
  mobile_app: {
    label: 'Mobile App (iOS & Android)',
    project_type: 'Mobile Application',
    project_title: 'Cross-Platform Mobile Application (Android & iOS)',
    timeline: '6 – 8 Weeks',
    items: [
      { title: 'Mobile Product UX & Prototype', description: 'Screen flows, design system, and interactive approval', qty: 1, unit_price: 25000 },
      { title: 'Android & iOS App Engineering', description: 'Flutter / native build, push notifications, offline caching', qty: 1, unit_price: 65000 },
      { title: 'Backend APIs, Database & Auth', description: 'Cloud database, role security, and admin control panel', qty: 1, unit_price: 30000 },
      { title: 'Play Store & App Store Release', description: 'Store submission, builds, and post-launch monitoring', qty: 1, unit_price: 10000 },
    ],
  },
  web_app: {
    label: 'Custom Web App / SaaS',
    project_type: 'Web Application',
    project_title: 'Custom Web Application & Admin Portal',
    timeline: '5 – 7 Weeks',
    items: [
      { title: 'System Architecture & UI Design', description: 'Role-based portal workflows, dashboards, and database schema', qty: 1, unit_price: 22000 },
      { title: 'Full-Stack Web Application', description: 'Authentication, CRUD modules, search, reporting & exports', qty: 1, unit_price: 55000 },
      { title: 'Cloud Hosting & Security Hardening', description: 'Row-level security, backups, and team training', qty: 1, unit_price: 8000 },
    ],
  },
  ai_automation: {
    label: 'AI Automation / EMEY CHAT',
    project_type: 'AI Automation',
    project_title: 'AI WhatsApp & Omnichannel Automation Setup',
    timeline: '2 – 3 Weeks',
    items: [
      { title: 'EMEY CHAT Omnichannel Setup', description: 'WhatsApp Business API / QR integration & unified inbox', qty: 1, unit_price: 15000 },
      { title: 'AI Assistant & Lead Qualification Flows', description: 'Custom business-trained AI replies, booking & CRM sync', qty: 1, unit_price: 22000 },
      { title: 'Testing, Team Onboarding & Support', description: 'Agent handoff rules and 30 days optimization', qty: 1, unit_price: 5000 },
    ],
  },
};

function generateQuoteNumber() {
  const num = Math.floor(100 + Math.random() * 899);
  return `QT-${new Date().getFullYear()}-${num}`;
}

export function formatMoney(amount, currency = 'INR') {
  const val = Number(amount) || 0;
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(val);
  }
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
}

function formatPdfMoney(amount, currency = 'INR') {
  const val = Number(amount) || 0;
  if (currency === 'USD') {
    return `USD ${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `INR ${val.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function computeQuoteTotals(quote) {
  const items = Array.isArray(quote.items) ? quote.items : [];
  const subtotal = items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.unit_price) || 0), 0);
  const discountPct = Math.max(0, Math.min(100, Number(quote.discount_percent) || 0));
  const discountAmt = (subtotal * discountPct) / 100;
  const taxable = Math.max(0, subtotal - discountAmt);
  const taxPct = Math.max(0, Math.min(100, Number(quote.tax_percent) || 0));
  const taxAmt = (taxable * taxPct) / 100;
  const total = taxable + taxAmt;
  return { subtotal, discountPct, discountAmt, taxPct, taxAmt, total };
}

async function fetchSavedQuotations() {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('quotations')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw new Error(error.message);
  return data || [];
}

async function saveQuotationRecord(quote, userId) {
  const supabase = requireSupabaseClient();
  const totals = computeQuoteTotals(quote);
  const record = {
    quote_number: quote.quote_number.trim() || generateQuoteNumber(),
    client_name: quote.client_name.trim(),
    client_company: quote.client_company?.trim() || null,
    client_email: quote.client_email?.trim() || null,
    client_phone: quote.client_phone?.trim() || null,
    project_type: quote.project_type,
    project_title: quote.project_title.trim(),
    currency: quote.currency || 'INR',
    tax_percent: Number(quote.tax_percent) || 0,
    discount_percent: Number(quote.discount_percent) || 0,
    timeline: quote.timeline?.trim() || null,
    payment_terms: quote.payment_terms?.trim() || null,
    notes: quote.notes?.trim() || null,
    items: quote.items,
    subtotal: totals.subtotal,
    total: totals.total,
    status: quote.status || 'sent',
    created_by: userId || null,
  };

  if (quote.id) {
    const { data, error } = await supabase.from('quotations').update(record).eq('id', quote.id).select().single();
    if (error) throw new Error(error.message);
    return data;
  }
  const { data, error } = await supabase.from('quotations').insert(record).select().single();
  if (error) throw new Error(error.message);
  return data;
}

async function deleteQuotationRecord(id) {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('quotations').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

async function loadLogoAsDataUrl() {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 200;
        canvas.height = img.naturalHeight || 200;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = 'assets/logo/ozmo-logo.jpg';
  });
}

export async function downloadQuotationPdf(quote, preparedByName = 'OZMO Sales Team') {
  const jsPDFCtor = window.jspdf?.jsPDF;
  if (!jsPDFCtor) {
    showToast({
      title: 'Using Print-to-PDF',
      message: 'Choose "Save as PDF" in your browser print dialog.',
      type: 'info',
    });
    window.print();
    return;
  }

  const doc = new jsPDFCtor({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const margin = 16;
  const contentW = pageW - margin * 2;
  const totals = computeQuoteTotals(quote);

  // Top neon green accent strip
  doc.setFillColor(43, 238, 52);
  doc.rect(0, 0, pageW, 2.5, 'F');

  // Header Logo + Brand
  const logoData = await loadLogoAsDataUrl();
  let textStartX = margin;
  if (logoData) {
    doc.addImage(logoData, 'JPEG', margin, 12, 16, 16);
    textStartX = margin + 20;
  }

  doc.setTextColor(20, 20, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('OZMO INNOVATIONS', textStartX, 18.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(115, 115, 115);
  doc.text('Software Development, Websites, Mobile Apps & AI Automation', textStartX, 23.5);
  doc.text(`Email: ${OZMO_CONTACT.email}   |   Phone: ${OZMO_CONTACT.phone}`, textStartX, 28);

  // Quotation badge top-right
  doc.setTextColor(20, 20, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('QUOTATION', pageW - margin, 18.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  doc.text(`Quote #: ${quote.quote_number}`, pageW - margin, 24, { align: 'right' });
  doc.text(`Date: ${formatDate(new Date())}`, pageW - margin, 28.5, { align: 'right' });

  doc.setDrawColor(234, 234, 234);
  doc.line(margin, 34, pageW - margin, 34);

  // Client & Project Summary Box
  let y = 41;
  doc.setFillColor(247, 248, 250);
  doc.roundedRect(margin, y, contentW, 29, 2.5, 2.5, 'F');
  doc.setDrawColor(234, 234, 234);
  doc.roundedRect(margin, y, contentW, 29, 2.5, 2.5, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(115, 115, 115);
  doc.text('PREPARED FOR', margin + 5, y + 6.5);
  doc.text('PROJECT SCOPE', margin + contentW * 0.52, y + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(20, 20, 20);
  doc.text(quote.client_name || 'Valued Client', margin + 5, y + 12.5);
  doc.text(quote.project_title || 'Digital Solution', margin + contentW * 0.52, y + 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(90, 90, 90);
  const clientLine2 = [quote.client_company, quote.client_phone].filter(Boolean).join(' · ') || 'Client Organization';
  const clientLine3 = quote.client_email || '';
  doc.text(clientLine2, margin + 5, y + 18);
  if (clientLine3) doc.text(clientLine3, margin + 5, y + 23);

  doc.text(`Category: ${quote.project_type || 'Website Development'}`, margin + contentW * 0.52, y + 18);
  doc.text(`Timeline: ${quote.timeline || 'To be confirmed'}   |   By: ${preparedByName}`, margin + contentW * 0.52, y + 23);

  // Line Items Table Header
  y = 78;
  doc.setFillColor(20, 20, 20);
  doc.rect(margin, y, contentW, 8.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('#', margin + 3, y + 5.7);
  doc.text('DELIVERABLE & DESCRIPTION', margin + 11, y + 5.7);
  doc.text('QTY', margin + 124, y + 5.7, { align: 'right' });
  doc.text('RATE', margin + 150, y + 5.7, { align: 'right' });
  doc.text('AMOUNT', pageW - margin - 3, y + 5.7, { align: 'right' });

  y += 10.5;
  const items = Array.isArray(quote.items) ? quote.items : [];

  items.forEach((item, idx) => {
    const descLines = item.description ? doc.splitTextToSize(item.description, 102) : [];
    const rowH = Math.max(12, 8 + descLines.length * 4.2);

    if (y + rowH > pageH - 60) {
      doc.addPage();
      y = 20;
    }

    if (idx % 2 === 1) {
      doc.setFillColor(250, 250, 252);
      doc.rect(margin, y - 2, contentW, rowH, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(20, 20, 20);
    doc.text(String(idx + 1).padStart(2, '0'), margin + 3, y + 3.5);
    doc.text(item.title || 'Service Item', margin + 11, y + 3.5);

    const qty = Number(item.qty) || 0;
    const rate = Number(item.unit_price) || 0;
    doc.setFont('helvetica', 'normal');
    doc.text(String(qty), margin + 124, y + 3.5, { align: 'right' });
    doc.text(formatPdfMoney(rate, quote.currency), margin + 150, y + 3.5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(formatPdfMoney(qty * rate, quote.currency), pageW - margin - 3, y + 3.5, { align: 'right' });

    if (descLines.length) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(115, 115, 115);
      doc.text(descLines, margin + 11, y + 8);
    }

    doc.setDrawColor(238, 238, 240);
    doc.line(margin, y + rowH - 2, pageW - margin, y + rowH - 2);
    y += rowH;
  });

  // Totals Section
  y += 5;
  if (y + 42 > pageH - 35) {
    doc.addPage();
    y = 20;
  }

  const sumX = pageW - margin - 74;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(90, 90, 90);
  doc.text('Subtotal', sumX, y + 4);
  doc.setTextColor(20, 20, 20);
  doc.text(formatPdfMoney(totals.subtotal, quote.currency), pageW - margin - 3, y + 4, { align: 'right' });
  y += 6.5;

  if (totals.discountAmt > 0) {
    doc.setTextColor(90, 90, 90);
    doc.text(`Discount (${totals.discountPct}%)`, sumX, y + 4);
    doc.setTextColor(22, 163, 74);
    doc.text(`- ${formatPdfMoney(totals.discountAmt, quote.currency)}`, pageW - margin - 3, y + 4, { align: 'right' });
    y += 6.5;
  }

  if (totals.taxPct > 0) {
    doc.setTextColor(90, 90, 90);
    doc.text(`GST / Tax (${totals.taxPct}%)`, sumX, y + 4);
    doc.setTextColor(20, 20, 20);
    doc.text(formatPdfMoney(totals.taxAmt, quote.currency), pageW - margin - 3, y + 4, { align: 'right' });
    y += 7;
  }

  doc.setFillColor(20, 20, 20);
  doc.roundedRect(sumX - 4, y + 1, 78, 10.5, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text('TOTAL ESTIMATE', sumX, y + 7.8);
  doc.setTextColor(43, 238, 52);
  doc.text(formatPdfMoney(totals.total, quote.currency), pageW - margin - 3, y + 7.8, { align: 'right' });

  // Terms & Notes
  y += 20;
  if (quote.payment_terms || quote.notes) {
    doc.setFillColor(247, 248, 250);
    const noteLines = quote.notes ? doc.splitTextToSize(quote.notes, contentW - 10) : [];
    const boxH = 16 + noteLines.length * 4.3;
    if (y + boxH > pageH - 25) {
      doc.addPage();
      y = 20;
    }
    doc.roundedRect(margin, y, contentW, boxH, 2.5, 2.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(20, 20, 20);
    doc.text('PAYMENT SCHEDULE & TERMS', margin + 5, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(82, 82, 91);
    if (quote.payment_terms) {
      doc.text(`Payment: ${quote.payment_terms}`, margin + 5, y + 11.5);
    }
    if (noteLines.length) {
      doc.text(noteLines, margin + 5, y + 16.5);
    }
  }

  // Footer
  doc.setDrawColor(234, 234, 234);
  doc.line(margin, pageH - 18, pageW - margin, pageH - 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(20, 20, 20);
  doc.text('OZMO Innovations', margin, pageH - 12);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(115, 115, 115);
  doc.text(`Valid for 15 days · ${OZMO_CONTACT.email} · ${OZMO_CONTACT.phone}`, pageW - margin, pageH - 12, { align: 'right' });

  const safeClient = String(quote.client_name || 'Client').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '');
  doc.save(`OZMO-Quotation-${safeClient || 'Proposal'}-${quote.quote_number}.pdf`);
  showToast({ title: 'PDF Downloaded', message: `Saved ${quote.quote_number}.pdf`, type: 'success' });
}

export async function renderQuotationsView(container, { currentUser, currentProfile }) {
  container.innerHTML = `<div class="skeleton" style="height:360px;border-radius:14px;"></div>`;

  let savedList = [];
  try {
    savedList = await fetchSavedQuotations();
  } catch {
    savedList = [];
  }

  const draft = {
    id: null,
    quote_number: generateQuoteNumber(),
    client_name: '',
    client_company: '',
    client_email: '',
    client_phone: '',
    project_type: 'Website Development',
    project_title: 'Custom Website & Digital Platform',
    currency: 'INR',
    tax_percent: 18,
    discount_percent: 0,
    timeline: '3 – 4 Weeks',
    payment_terms: '50% Advance · 30% Staging Review · 20% Final Launch',
    notes: 'Includes responsive design across mobile & desktop, cloud deployment, SSL setup, and 30 days complimentary post-launch support.',
    items: QUOTATION_PRESETS.website.items.map((x) => ({ ...x })),
    status: 'sent',
  };

  const renderPage = () => {
    const totals = computeQuoteTotals(draft);

    container.innerHTML = `
      <div class="section-header animate-fade-in">
        <div>
          <h2 class="section-title">Client Quotation &amp; PDF Builder</h2>
          <p class="section-subtitle">Create branded OZMO Innovations proposals for websites, mobile apps, and AI solutions, then download as PDF.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary" id="qt-print-btn"><i data-lucide="printer"></i> Print</button>
          <button type="button" class="btn btn-secondary" id="qt-save-btn"><i data-lucide="bookmark-check"></i> Save Quote</button>
          <button type="button" class="btn btn-accent" id="qt-download-pdf-btn"><i data-lucide="download"></i> Download PDF</button>
        </div>
      </div>

      <div class="card no-print">
        <div class="card-body" style="padding:14px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <span style="font-size:0.78rem;font-weight:600;color:var(--color-text-secondary);">QUICK TEMPLATES</span>
          <div class="filter-pills">
            ${Object.entries(QUOTATION_PRESETS)
              .map(
                ([key, p]) => `
              <button type="button" class="filter-pill" data-qt-preset="${key}">${escapeHtml(p.label)}</button>
            `
              )
              .join('')}
            <button type="button" class="filter-pill" id="qt-new-blank">+ New Blank</button>
          </div>
        </div>
      </div>

      <div class="quotation-workspace">
        <!-- Left Editor -->
        <div class="card no-print">
          <div class="card-header">
            <div>
              <div class="card-title">Quotation Details</div>
              <div class="card-subtitle">Live preview updates automatically on the right</div>
            </div>
            <span class="badge badge-neutral font-mono">${escapeHtml(draft.quote_number)}</span>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:18px;">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Client Name <span class="required">*</span></label>
                <input type="text" id="qt-client-name" class="form-control" value="${escapeHtml(draft.client_name)}" placeholder="e.g., Rahul Sharma">
              </div>
              <div class="form-group">
                <label class="form-label">Company / Business</label>
                <input type="text" id="qt-client-company" class="form-control" value="${escapeHtml(draft.client_company)}" placeholder="e.g., Apex Builders">
              </div>
              <div class="form-group">
                <label class="form-label">Client Email</label>
                <input type="email" id="qt-client-email" class="form-control" value="${escapeHtml(draft.client_email)}" placeholder="client@company.com">
              </div>
              <div class="form-group">
                <label class="form-label">Client Phone</label>
                <input type="text" id="qt-client-phone" class="form-control" value="${escapeHtml(draft.client_phone)}" placeholder="+91 98...">
              </div>
              <div class="form-group">
                <label class="form-label">Solution Type</label>
                <select id="qt-project-type" class="form-control">
                  ${PROJECT_CATEGORIES.map(
                    (c) => `<option value="${escapeHtml(c)}" ${draft.project_type === c ? 'selected' : ''}>${escapeHtml(c)}</option>`
                  ).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Project Title</label>
                <input type="text" id="qt-project-title" class="form-control" value="${escapeHtml(draft.project_title)}">
              </div>
              <div class="form-group">
                <label class="form-label">Quote Number</label>
                <input type="text" id="qt-number" class="form-control font-mono" value="${escapeHtml(draft.quote_number)}">
              </div>
              <div class="form-group">
                <label class="form-label">Estimated Timeline</label>
                <input type="text" id="qt-timeline" class="form-control" value="${escapeHtml(draft.timeline)}">
              </div>
              <div class="form-group">
                <label class="form-label">Currency</label>
                <select id="qt-currency" class="form-control">
                  <option value="INR" ${draft.currency === 'INR' ? 'selected' : ''}>INR (₹)</option>
                  <option value="USD" ${draft.currency === 'USD' ? 'selected' : ''}>USD ($)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">GST / Tax %</label>
                <input type="number" id="qt-tax" class="form-control" min="0" max="100" step="0.5" value="${draft.tax_percent}">
              </div>
              <div class="form-group">
                <label class="form-label">Discount %</label>
                <input type="number" id="qt-discount" class="form-control" min="0" max="100" step="0.5" value="${draft.discount_percent}">
              </div>
              <div class="form-group">
                <label class="form-label">Payment Terms</label>
                <input type="text" id="qt-terms" class="form-control" value="${escapeHtml(draft.payment_terms)}">
              </div>
            </div>

            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                <label class="form-label" style="margin:0;">Line Items / Deliverables</label>
                <button type="button" class="btn btn-secondary btn-sm" id="qt-add-item"><i data-lucide="plus"></i> Add Item</button>
              </div>
              <div id="qt-items-editor" style="display:flex;flex-direction:column;gap:10px;">
                ${draft.items
                  .map(
                    (it, idx) => `
                  <div class="qt-item-box">
                    <div style="display:grid;grid-template-columns:1fr 72px 120px auto;gap:8px;align-items:center;">
                      <input type="text" class="form-control" data-item-title="${idx}" placeholder="Deliverable title" value="${escapeHtml(it.title)}">
                      <input type="number" class="form-control" data-item-qty="${idx}" min="1" value="${it.qty}">
                      <input type="number" class="form-control" data-item-price="${idx}" min="0" value="${it.unit_price}">
                      <button type="button" class="btn btn-ghost btn-icon btn-sm" data-item-del="${idx}" style="color:var(--color-danger);"><i data-lucide="trash-2"></i></button>
                    </div>
                    <input type="text" class="form-control" style="margin-top:6px;height:32px;font-size:0.8rem;" data-item-desc="${idx}" placeholder="Short scope description..." value="${escapeHtml(it.description || '')}">
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Additional Notes &amp; Scope</label>
              <textarea id="qt-notes" class="form-control" rows="2">${escapeHtml(draft.notes)}</textarea>
            </div>
          </div>
        </div>

        <!-- Right Live Printable A4 Sheet Preview -->
        <div class="qt-paper-wrap">
          <div class="qt-paper" id="qt-printable-sheet">
            <div class="qt-paper-accent"></div>
            <div class="qt-paper-header">
              <div style="display:flex;align-items:center;gap:12px;">
                <img src="assets/logo/ozmo-logo.jpg" alt="OZMO Innovations" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:1px solid var(--color-border);">
                <div>
                  <div style="font-family:var(--font-display);font-size:1.15rem;font-weight:700;letter-spacing:-0.02em;">OZMO INNOVATIONS</div>
                  <div style="font-size:0.75rem;color:var(--color-text-secondary);">${escapeHtml(OZMO_CONTACT.tagline)}</div>
                  <div style="font-size:0.75rem;color:var(--color-text);margin-top:2px;">
                    ${escapeHtml(OZMO_CONTACT.email)} · ${escapeHtml(OZMO_CONTACT.phone)}
                  </div>
                </div>
              </div>
              <div style="text-align:right;">
                <div style="font-family:var(--font-display);font-size:1.35rem;font-weight:700;letter-spacing:-0.02em;">QUOTATION</div>
                <div class="font-mono" style="font-size:0.78rem;color:var(--color-text-secondary);">${escapeHtml(draft.quote_number)}</div>
                <div style="font-size:0.75rem;color:var(--color-text-secondary);">${escapeHtml(formatDate(new Date()))}</div>
              </div>
            </div>

            <div class="qt-paper-meta-grid">
              <div>
                <div class="qt-meta-label">PREPARED FOR</div>
                <div style="font-weight:700;font-size:0.95rem;">${escapeHtml(draft.client_name || 'Valued Client')}</div>
                <div style="font-size:0.8rem;color:var(--color-text-secondary);">
                  ${escapeHtml([draft.client_company, draft.client_phone].filter(Boolean).join(' · ') || 'Client Organization')}
                </div>
                ${draft.client_email ? `<div style="font-size:0.78rem;color:var(--color-text-secondary);">${escapeHtml(draft.client_email)}</div>` : ''}
              </div>
              <div>
                <div class="qt-meta-label">PROJECT SCOPE</div>
                <div style="font-weight:700;font-size:0.95rem;">${escapeHtml(draft.project_title || 'Digital Solution')}</div>
                <div style="font-size:0.8rem;color:var(--color-text-secondary);">${escapeHtml(draft.project_type)} · ${escapeHtml(draft.timeline || 'Standard Delivery')}</div>
                <div style="font-size:0.78rem;color:var(--color-text-secondary);">Prepared by ${escapeHtml(currentProfile.full_name)}</div>
              </div>
            </div>

            <table class="qt-paper-table">
              <thead>
                <tr>
                  <th>Deliverable</th>
                  <th style="text-align:right;">Qty</th>
                  <th style="text-align:right;">Rate</th>
                  <th style="text-align:right;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${draft.items
                  .map(
                    (it) => `
                  <tr>
                    <td>
                      <div style="font-weight:600;">${escapeHtml(it.title || 'Service Deliverable')}</div>
                      ${it.description ? `<div style="font-size:0.75rem;color:var(--color-text-secondary);">${escapeHtml(it.description)}</div>` : ''}
                    </td>
                    <td style="text-align:right;">${Number(it.qty) || 0}</td>
                    <td style="text-align:right;">${escapeHtml(formatMoney(it.unit_price, draft.currency))}</td>
                    <td style="text-align:right;font-weight:600;">${escapeHtml(formatMoney((Number(it.qty) || 0) * (Number(it.unit_price) || 0), draft.currency))}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>

            <div class="qt-paper-totals">
              <div class="qt-total-row"><span>Subtotal</span><span>${escapeHtml(formatMoney(totals.subtotal, draft.currency))}</span></div>
              ${
                totals.discountAmt > 0
                  ? `<div class="qt-total-row"><span>Discount (${totals.discountPct}%)</span><span style="color:var(--color-success);">- ${escapeHtml(formatMoney(totals.discountAmt, draft.currency))}</span></div>`
                  : ''
              }
              ${
                totals.taxPct > 0
                  ? `<div class="qt-total-row"><span>GST / Tax (${totals.taxPct}%)</span><span>${escapeHtml(formatMoney(totals.taxAmt, draft.currency))}</span></div>`
                  : ''
              }
              <div class="qt-grand-total">
                <span>Total Estimate</span>
                <span>${escapeHtml(formatMoney(totals.total, draft.currency))}</span>
              </div>
            </div>

            <div class="qt-paper-terms">
              <div style="font-weight:600;font-size:0.78rem;margin-bottom:4px;">Payment Terms &amp; Notes</div>
              <div style="font-size:0.76rem;color:var(--color-text-secondary);">${escapeHtml(draft.payment_terms)}</div>
              ${draft.notes ? `<div style="font-size:0.76rem;color:var(--color-text-secondary);margin-top:4px;">${escapeHtml(draft.notes)}</div>` : ''}
            </div>

            <div class="qt-paper-footer">
              <strong>OZMO Innovations</strong>
              <span>${escapeHtml(OZMO_CONTACT.email)} · ${escapeHtml(OZMO_CONTACT.phone)}</span>
            </div>
          </div>
        </div>
      </div>

      ${
        savedList.length
          ? `<div class="card no-print">
               <div class="card-header">
                 <div>
                   <div class="card-title">Saved Client Quotations</div>
                   <div class="card-subtitle">Reopen, edit, or re-download previously created proposals</div>
                 </div>
               </div>
               <div class="table-wrap">
                 <table class="data-table">
                   <thead>
                     <tr>
                       <th>Quote #</th>
                       <th>Client</th>
                       <th>Project</th>
                       <th>Total</th>
                       <th>Date</th>
                       <th style="text-align:right;">Actions</th>
                     </tr>
                   </thead>
                   <tbody>
                     ${savedList
                       .map(
                         (q) => `
                       <tr>
                         <td class="font-mono">${escapeHtml(q.quote_number)}</td>
                         <td><strong>${escapeHtml(q.client_name)}</strong>${q.client_company ? `<div class="list-sub">${escapeHtml(q.client_company)}</div>` : ''}</td>
                         <td>${escapeHtml(q.project_title)}<div class="list-sub">${escapeHtml(q.project_type)}</div></td>
                         <td><strong>${escapeHtml(formatMoney(q.total, q.currency))}</strong></td>
                         <td style="font-size:0.8rem;">${escapeHtml(formatDate(q.created_at))}</td>
                         <td style="text-align:right;">
                           <div style="display:inline-flex;gap:6px;">
                             <button type="button" class="btn btn-secondary btn-sm" data-load-qt="${q.id}">Load</button>
                             <button type="button" class="btn btn-accent btn-sm" data-pdf-qt="${q.id}"><i data-lucide="download"></i> PDF</button>
                             <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-qt="${q.id}" style="color:var(--color-danger);"><i data-lucide="trash-2"></i></button>
                           </div>
                         </td>
                       </tr>
                     `
                       )
                       .join('')}
                   </tbody>
                 </table>
               </div>
             </div>`
          : ''
      }
    `;

    refreshIcons();
    bindQuoteEvents();
  };

  const syncPaperPreviewOnly = () => {
    const totals = computeQuoteTotals(draft);
    const paper = document.getElementById('qt-printable-sheet');
    if (!paper) return;
    // Re-render just the preview cleanly without losing input focus
    paper.innerHTML = `
      <div class="qt-paper-accent"></div>
      <div class="qt-paper-header">
        <div style="display:flex;align-items:center;gap:12px;">
          <img src="assets/logo/ozmo-logo.jpg" alt="OZMO Innovations" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:1px solid var(--color-border);">
          <div>
            <div style="font-family:var(--font-display);font-size:1.15rem;font-weight:700;letter-spacing:-0.02em;">OZMO INNOVATIONS</div>
            <div style="font-size:0.75rem;color:var(--color-text-secondary);">${escapeHtml(OZMO_CONTACT.tagline)}</div>
            <div style="font-size:0.75rem;color:var(--color-text);margin-top:2px;">
              ${escapeHtml(OZMO_CONTACT.email)} · ${escapeHtml(OZMO_CONTACT.phone)}
            </div>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-family:var(--font-display);font-size:1.35rem;font-weight:700;letter-spacing:-0.02em;">QUOTATION</div>
          <div class="font-mono" style="font-size:0.78rem;color:var(--color-text-secondary);">${escapeHtml(draft.quote_number)}</div>
          <div style="font-size:0.75rem;color:var(--color-text-secondary);">${escapeHtml(formatDate(new Date()))}</div>
        </div>
      </div>

      <div class="qt-paper-meta-grid">
        <div>
          <div class="qt-meta-label">PREPARED FOR</div>
          <div style="font-weight:700;font-size:0.95rem;">${escapeHtml(draft.client_name || 'Valued Client')}</div>
          <div style="font-size:0.8rem;color:var(--color-text-secondary);">
            ${escapeHtml([draft.client_company, draft.client_phone].filter(Boolean).join(' · ') || 'Client Organization')}
          </div>
          ${draft.client_email ? `<div style="font-size:0.78rem;color:var(--color-text-secondary);">${escapeHtml(draft.client_email)}</div>` : ''}
        </div>
        <div>
          <div class="qt-meta-label">PROJECT SCOPE</div>
          <div style="font-weight:700;font-size:0.95rem;">${escapeHtml(draft.project_title || 'Digital Solution')}</div>
          <div style="font-size:0.8rem;color:var(--color-text-secondary);">${escapeHtml(draft.project_type)} · ${escapeHtml(draft.timeline || 'Standard Delivery')}</div>
          <div style="font-size:0.78rem;color:var(--color-text-secondary);">Prepared by ${escapeHtml(currentProfile.full_name)}</div>
        </div>
      </div>

      <table class="qt-paper-table">
        <thead>
          <tr>
            <th>Deliverable</th>
            <th style="text-align:right;">Qty</th>
            <th style="text-align:right;">Rate</th>
            <th style="text-align:right;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${draft.items
            .map(
              (it) => `
            <tr>
              <td>
                <div style="font-weight:600;">${escapeHtml(it.title || 'Service Deliverable')}</div>
                ${it.description ? `<div style="font-size:0.75rem;color:var(--color-text-secondary);">${escapeHtml(it.description)}</div>` : ''}
              </td>
              <td style="text-align:right;">${Number(it.qty) || 0}</td>
              <td style="text-align:right;">${escapeHtml(formatMoney(it.unit_price, draft.currency))}</td>
              <td style="text-align:right;font-weight:600;">${escapeHtml(formatMoney((Number(it.qty) || 0) * (Number(it.unit_price) || 0), draft.currency))}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>

      <div class="qt-paper-totals">
        <div class="qt-total-row"><span>Subtotal</span><span>${escapeHtml(formatMoney(totals.subtotal, draft.currency))}</span></div>
        ${
          totals.discountAmt > 0
            ? `<div class="qt-total-row"><span>Discount (${totals.discountPct}%)</span><span style="color:var(--color-success);">- ${escapeHtml(formatMoney(totals.discountAmt, draft.currency))}</span></div>`
            : ''
        }
        ${
          totals.taxPct > 0
            ? `<div class="qt-total-row"><span>GST / Tax (${totals.taxPct}%)</span><span>${escapeHtml(formatMoney(totals.taxAmt, draft.currency))}</span></div>`
            : ''
        }
        <div class="qt-grand-total">
          <span>Total Estimate</span>
          <span>${escapeHtml(formatMoney(totals.total, draft.currency))}</span>
        </div>
      </div>

      <div class="qt-paper-terms">
        <div style="font-weight:600;font-size:0.78rem;margin-bottom:4px;">Payment Terms &amp; Notes</div>
        <div style="font-size:0.76rem;color:var(--color-text-secondary);">${escapeHtml(draft.payment_terms)}</div>
        ${draft.notes ? `<div style="font-size:0.76rem;color:var(--color-text-secondary);margin-top:4px;">${escapeHtml(draft.notes)}</div>` : ''}
      </div>

      <div class="qt-paper-footer">
        <strong>OZMO Innovations</strong>
        <span>${escapeHtml(OZMO_CONTACT.email)} · ${escapeHtml(OZMO_CONTACT.phone)}</span>
      </div>
    `;
  };

  const bindQuoteEvents = () => {
    const fieldMap = [
      ['qt-client-name', 'client_name'],
      ['qt-client-company', 'client_company'],
      ['qt-client-email', 'client_email'],
      ['qt-client-phone', 'client_phone'],
      ['qt-project-type', 'project_type'],
      ['qt-project-title', 'project_title'],
      ['qt-number', 'quote_number'],
      ['qt-timeline', 'timeline'],
      ['qt-currency', 'currency'],
      ['qt-tax', 'tax_percent'],
      ['qt-discount', 'discount_percent'],
      ['qt-terms', 'payment_terms'],
      ['qt-notes', 'notes'],
    ];

    fieldMap.forEach(([id, prop]) => {
      const el = document.getElementById(id);
      el?.addEventListener('input', (e) => {
        draft[prop] = e.target.value;
        syncPaperPreviewOnly();
      });
      el?.addEventListener('change', (e) => {
        draft[prop] = e.target.value;
        syncPaperPreviewOnly();
      });
    });

    container.querySelectorAll('[data-item-title]').forEach((inp) =>
      inp.addEventListener('input', (e) => {
        draft.items[Number(inp.dataset.itemTitle)].title = e.target.value;
        syncPaperPreviewOnly();
      })
    );
    container.querySelectorAll('[data-item-qty]').forEach((inp) =>
      inp.addEventListener('input', (e) => {
        draft.items[Number(inp.dataset.itemQty)].qty = Number(e.target.value) || 0;
        syncPaperPreviewOnly();
      })
    );
    container.querySelectorAll('[data-item-price]').forEach((inp) =>
      inp.addEventListener('input', (e) => {
        draft.items[Number(inp.dataset.itemPrice)].unit_price = Number(e.target.value) || 0;
        syncPaperPreviewOnly();
      })
    );
    container.querySelectorAll('[data-item-desc]').forEach((inp) =>
      inp.addEventListener('input', (e) => {
        draft.items[Number(inp.dataset.itemDesc)].description = e.target.value;
        syncPaperPreviewOnly();
      })
    );
    container.querySelectorAll('[data-item-del]').forEach((btn) =>
      btn.addEventListener('click', () => {
        if (draft.items.length <= 1) {
          showToast({ title: 'Keep at least 1 deliverable row', type: 'warning' });
          return;
        }
        draft.items.splice(Number(btn.dataset.itemDel), 1);
        renderPage();
      })
    );

    document.getElementById('qt-add-item')?.addEventListener('click', () => {
      draft.items.push({ title: '', description: '', qty: 1, unit_price: 5000 });
      renderPage();
    });

    container.querySelectorAll('[data-qt-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = QUOTATION_PRESETS[btn.dataset.qtPreset];
        if (!preset) return;
        draft.id = null;
        draft.quote_number = generateQuoteNumber();
        draft.project_type = preset.project_type;
        draft.project_title = preset.project_title;
        draft.timeline = preset.timeline;
        draft.items = preset.items.map((x) => ({ ...x }));
        renderPage();
        showToast({ title: `Loaded ${preset.label} template`, type: 'info' });
      });
    });

    document.getElementById('qt-new-blank')?.addEventListener('click', () => {
      draft.id = null;
      draft.quote_number = generateQuoteNumber();
      draft.client_name = '';
      draft.client_company = '';
      draft.client_email = '';
      draft.client_phone = '';
      draft.items = [{ title: 'Custom Software / Website Scope', description: '', qty: 1, unit_price: 15000 }];
      renderPage();
    });

    document.getElementById('qt-print-btn')?.addEventListener('click', () => window.print());

    document.getElementById('qt-download-pdf-btn')?.addEventListener('click', async () => {
      await downloadQuotationPdf(draft, currentProfile.full_name);
    });

    document.getElementById('qt-save-btn')?.addEventListener('click', async () => {
      if (!draft.client_name.trim()) {
        showToast({ title: 'Client Name required', message: 'Enter a client name before saving.', type: 'warning' });
        return;
      }
      try {
        const saved = await saveQuotationRecord(draft, currentUser.id);
        draft.id = saved.id;
        savedList = await fetchSavedQuotations();
        renderPage();
        showToast({ title: 'Quotation saved', message: `${saved.quote_number} saved.`, type: 'success' });
      } catch (err) {
        showToast({ title: 'Save failed', message: err.message, type: 'error' });
      }
    });

    container.querySelectorAll('[data-load-qt]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const found = savedList.find((q) => q.id === btn.dataset.loadQt);
        if (!found) return;
        Object.assign(draft, {
          ...found,
          items: Array.isArray(found.items) ? found.items.map((x) => ({ ...x })) : [],
        });
        renderPage();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      })
    );

    container.querySelectorAll('[data-pdf-qt]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const found = savedList.find((q) => q.id === btn.dataset.pdfQt);
        if (found) await downloadQuotationPdf(found, currentProfile.full_name);
      })
    );

    container.querySelectorAll('[data-del-qt]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const ok = await confirmDialog({
          title: 'Delete quotation',
          message: 'Remove this saved quotation?',
          confirmText: 'Delete',
          danger: true,
        });
        if (!ok) return;
        try {
          await deleteQuotationRecord(btn.dataset.delQt);
          savedList = await fetchSavedQuotations();
          renderPage();
          showToast({ title: 'Quotation deleted', type: 'success' });
        } catch (err) {
          showToast({ title: 'Delete failed', message: err.message, type: 'error' });
        }
      })
    );
  };

  renderPage();
}
