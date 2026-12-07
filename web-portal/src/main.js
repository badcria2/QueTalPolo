import { createClient } from '@supabase/supabase-js';
import {
  calculateSuggestedPrice,
  defaultPricingSettings,
  dtfSizeReference,
  escapeHtml,
  formatMoney,
  garmentMeasurements,
  normalizeLines,
  summarizeLines,
} from './core.js';
import './style.css';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const businessPhone = '+51 991 585 760';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
let authClient;
let activeView = 'quotes';
let selectedCut = 'Normal';
let selectedSize = 'M';
let pricingSettings = { ...defaultPricingSettings };
let quoteDraft = newDraft('quotes');
let saleDraft = newDraft('quickSales');

function today() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function emptyLine() {
  return { description: '', color: '', size: '', quantity: '1', poloCost: '', unitPrice: '', designs: [] };
}

function newDraft(kind) {
  return {
    client: '',
    date: today(),
    validity: '7',
    payment: 'Pendiente',
    lines: [emptyLine()],
    kind,
  };
}

function setMessage(element, message, type = '') {
  element.textContent = message;
  element.className = `message${type ? ` ${type}` : ''}`;
}

function showLogin(message = '') {
  quoteDraft = newDraft('quotes');
  saleDraft = newDraft('quickSales');
  pricingSettings = { ...defaultPricingSettings };
  activeView = 'quotes';
  $('#signedInEmail').textContent = '';
  $('#configView').hidden = true;
  $('#portalView').hidden = true;
  $('#authView').hidden = false;
  setMessage($('#authMessage'), message, message ? 'error' : '');
}

const pricingFields = [
  ['dtfMeterCost', 'Costo DTF por metro (S/)', '0.01', '0'],
  ['rollWidth', 'Ancho del rollo DTF (cm)', '0.1', '0.1'],
  ['wastePercent', 'Merma (%)', '0.1', '0'],
  ['commissionPercent', 'Comisión e impuesto (%)', '0.1', '0'],
  ['marginPercent', 'Margen (%)', '0.1', '0'],
  ['laborCost', 'Mano de obra por polo (S/)', '0.01', '0'],
  ['packagingCost', 'Empaque por polo (S/)', '0.01', '0'],
  ['otherCost', 'Otros costos por polo (S/)', '0.01', '0'],
];

function renderPricingSettings(settings) {
  return `<div class="pricing-panel">
    <h2>Cálculo del precio sugerido</h2>
    <p class="muted">Valores iniciales basados en la configuración base de escritorio. Verifica y ajusta tus costos: este portal no los sincroniza con el inventario.</p>
    <div class="form-grid">${pricingFields.map(([key, label, step, min]) => `<label>${label}<input class="pricing-field" data-pricing="${key}" type="number" min="${min}" step="${step}" value="${escapeHtml(settings[key])}" required></label>`).join('')}</div>
  </div>`;
}

function renderPriceSuggestion(line, index) {
  const result = calculateSuggestedPrice(line, pricingSettings);
  if (!result.valid) {
    return `<div class="price-suggestion pending" aria-live="polite"><b>Precio sugerido pendiente</b><span>${escapeHtml(result.message)}</span></div>`;
  }

  return `<div class="price-suggestion" aria-live="polite">
    <div class="price-suggestion-heading"><span>Precio sugerido por polo</span><strong>${formatMoney(result.unitPrice)}</strong></div>
    <div class="price-breakdown">
      <span>Costo del polo <b>${formatMoney(result.poloCost)}</b></span>
      <span>DTF con merma <b>${formatMoney(result.dtfCost)}</b></span>
      <span>Mano de obra <b>${formatMoney(result.laborCost)}</b></span>
      <span>Empaque <b>${formatMoney(result.packagingCost)}</b></span>
      <span>Otros costos <b>${formatMoney(result.otherCost)}</b></span>
      <span>Costo unitario <b>${formatMoney(result.unitCost)}</b></span>
      <span>Comisión e impuesto <b>${formatMoney(result.commission)}</b></span>
      <span>Ganancia estimada <b>${formatMoney(result.profit)}</b></span>
    </div>
    <button class="button subtle" type="button" data-action="applySuggestedPrice" data-line="${index}">Usar precio sugerido</button>
  </div>`;
}

function showPortal(user) {
  $('#configView').hidden = true;
  $('#authView').hidden = true;
  $('#portalView').hidden = false;
  const email = user.email || 'Personal autorizado';
  const needsRender = $('#signedInEmail').textContent !== email;
  $('#signedInEmail').textContent = email;
  if (needsRender) renderView();
}

function makeDesignCard(design, lineIndex, designIndex) {
  return `<div class="design-card">
    <label>Nombre del diseño<input class="design-name" data-line="${lineIndex}" data-design="${designIndex}" value="${escapeHtml(design.name || '')}" placeholder="Logo frontal"></label>
    <label>Ancho DTF (cm)<input class="design-width" data-line="${lineIndex}" data-design="${designIndex}" type="number" min="0.1" step="0.1" value="${escapeHtml(design.width || '')}"></label>
    <label>Alto DTF (cm)<input class="design-height" data-line="${lineIndex}" data-design="${designIndex}" type="number" min="0.1" step="0.1" value="${escapeHtml(design.height || '')}"></label>
    <button class="button subtle remove-design" type="button" data-action="removeDesign" data-line="${lineIndex}" data-design="${designIndex}" aria-label="Quitar diseño">Quitar</button>
  </div>`;
}

function makeLineCard(line, index) {
  return `<article class="line-card" data-line-card="${index}">
    <div class="line-heading"><h3>Producto ${index + 1}</h3>${index > 0 ? `<button class="button subtle" type="button" data-action="removeLine" data-line="${index}">Quitar producto</button>` : ''}</div>
    <div class="form-grid">
      <label class="wide">Producto o descripción<input class="line-description" value="${escapeHtml(line.description)}" required placeholder="Polo estampado personalizado"></label>
      <label>Color<input class="line-color" value="${escapeHtml(line.color)}" placeholder="Negro"></label>
      <label>Talla<input class="line-size" value="${escapeHtml(line.size)}" placeholder="M"></label>
      <label>Cantidad<input class="line-quantity" type="number" min="1" step="1" value="${escapeHtml(line.quantity)}" required></label>
      <label>Costo base del polo (S/)<input class="line-cost" type="number" min="0" step="0.01" value="${escapeHtml(line.poloCost)}" placeholder="Ej. 18.00"></label>
      <label>Precio unitario (S/)<input class="line-price" type="number" min="0" step="0.01" value="${escapeHtml(line.unitPrice)}" required></label>
    </div>
    <div class="design-heading"><b>Diseños DTF</b><button class="button subtle" type="button" data-action="addDesign" data-line="${index}">Agregar diseño</button></div>
    ${line.designs.map((design, designIndex) => makeDesignCard(design, index, designIndex)).join('')}
    ${renderPriceSuggestion(line, index)}
  </article>`;
}

function renderEntryView(kind) {
  const draft = kind === 'quotes' ? quoteDraft : saleDraft;
  const isQuote = kind === 'quotes';
  const title = isQuote ? 'Crear cotización' : 'Crear comprobante de venta rápida';
  return `<section class="panel">
    <div class="section-title"><div><p class="eyebrow">${isQuote ? 'Propuesta comercial' : 'Comprobante interno'}</p><h1>${title}</h1></div><span class="manual-badge">Ingreso manual · sin inventario</span></div>
    <p class="muted">${isQuote
      ? 'Ingresa el costo base y las medidas DTF para obtener un precio sugerido. El portal no consulta el inventario.'
      : 'Genera un comprobante PDF manual. No registra ventas ni modifica existencias del sistema de escritorio.'}</p>
    <form id="${kind}Form" novalidate>
      <div class="form-grid header-fields">
        <label>${isQuote ? 'Cliente / empresa' : 'Cliente'}<input class="header-client" value="${escapeHtml(draft.client)}" placeholder="Nombre del cliente" ${isQuote ? 'required' : ''}></label>
        <label>Fecha<input class="header-date" type="date" value="${escapeHtml(draft.date)}" required></label>
        ${isQuote
          ? '<label>Vigencia (días)<input class="header-validity" type="number" min="1" step="1" value="' + escapeHtml(draft.validity) + '" required></label>'
          : `<label>Estado de pago<select class="header-payment">${['Pendiente', 'Pagado'].map(status => `<option ${status === draft.payment ? 'selected' : ''}>${status}</option>`).join('')}</select></label>`}
      </div>
      ${renderPricingSettings(pricingSettings)}
      <div class="line-list">${draft.lines.map(makeLineCard).join('')}</div>
      <div class="actions">
        <button class="button secondary" type="button" data-action="addLine" data-kind="${kind}">Agregar producto</button>
        <button class="button primary" type="button" data-action="${isQuote ? 'printQuote' : 'printSale'}">${isQuote ? 'Generar cotización PDF' : 'Generar comprobante PDF'}</button>
      </div>
    </form>
  </section>
  <aside class="notice"><b>Privacidad:</b> los datos y costos ingresados solo se calculan en esta sesión. No hay catálogo, historial compartido ni conexión al inventario; el PDF muestra precios de venta, no el desglose de costos.</aside>`;
}

function readForm(kind) {
  const isQuote = kind === 'quotes';
  const form = $(`#${kind}Form`);
  const draft = isQuote ? quoteDraft : saleDraft;
  pricingSettings = {
    ...defaultPricingSettings,
    ...Object.fromEntries($$('.pricing-field', form).map((field) => [field.dataset.pricing, field.value])),
  };
  draft.client = $('.header-client', form).value.trim();
  draft.date = $('.header-date', form).value;
  if (isQuote) draft.validity = $('.header-validity', form).value;
  else draft.payment = $('.header-payment', form).value;
  draft.lines = $$('.line-card', form).map((card) => ({
    description: $('.line-description', card).value,
    color: $('.line-color', card).value,
    size: $('.line-size', card).value,
    quantity: $('.line-quantity', card).value,
    poloCost: $('.line-cost', card).value,
    unitPrice: $('.line-price', card).value,
    designs: $$('.design-card', card).map((design) => ({
      name: $('.design-name', design).value,
      width: $('.design-width', design).value,
      height: $('.design-height', design).value,
    })),
  }));
  return draft;
}

function refreshPriceSuggestions(kind, target) {
  const draft = readForm(kind);
  const form = $(`#${kind}Form`);
  const changedLine = target.closest('.line-card');
  const cards = changedLine ? [changedLine] : $$('.line-card', form);
  cards.forEach((card) => {
    const index = Number(card.dataset.lineCard);
    $('.price-suggestion', card).outerHTML = renderPriceSuggestion(draft.lines[index], index);
  });
}

function validateHeader(draft, kind) {
  if (kind === 'quotes' && !draft.client) throw new Error('Escribe el nombre del cliente para la cotización.');
  if (!draft.date || Number.isNaN(new Date(`${draft.date}T00:00:00`).getTime())) {
    throw new Error('Selecciona una fecha válida.');
  }
  if (kind === 'quotes' && (!Number.isInteger(Number(draft.validity)) || Number(draft.validity) < 1)) {
    throw new Error('La vigencia debe ser un número entero de al menos un día.');
  }
}

function printDocument(title, content) {
  const printWindow = window.open('about:blank', '_blank');
  if (!printWindow) throw new Error('Permite ventanas emergentes para generar el PDF.');
  printWindow.document.open();
  printWindow.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
    <style>
      @page{size:A4;margin:16mm}*{box-sizing:border-box}body{font:13px Arial,sans-serif;color:#202124;margin:0}
      header{text-align:center;border-bottom:3px solid #c99a18;padding:8px 0 14px}h1{font-size:23px;margin:0 0 5px}
      h2{font-size:16px;margin:22px 0 9px}.meta{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #ddd}
      table{width:100%;border-collapse:collapse;margin-top:16px}th,td{text-align:left;padding:8px 7px;border-bottom:1px solid #ddd;vertical-align:top}
      th{background:#f8f3e7}.number{text-align:right;white-space:nowrap}.designs{margin-top:5px;color:#555;font-size:11px}
      .total{margin-top:14px;text-align:right;font-size:20px;font-weight:bold}.note{margin-top:22px;color:#555;font-size:11px;line-height:1.5}
      footer{margin-top:24px;padding-top:10px;border-top:1px solid #ddd;text-align:center;color:#555;font-size:11px}
      tr{break-inside:avoid}
    </style></head><body>${content}</body></html>`);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 250);
}

function documentLineRows(lines) {
  return lines.map((line, index) => {
    const description = [line.description, line.color, line.size ? `Talla ${line.size}` : ''].filter(Boolean).join(' · ');
    const designs = line.designs.length
      ? `<div class="designs">${line.designs.map((design) => `${escapeHtml(design.name)} · ${design.width} × ${design.height} cm`).join('<br>')}</div>`
      : '';
    return `<tr><td>${index + 1}</td><td><b>${escapeHtml(description)}</b>${designs}</td><td class="number">${line.quantity}</td><td class="number">${formatMoney(line.unitPrice)}</td><td class="number">${formatMoney(line.total)}</td></tr>`;
  }).join('');
}

function generateQuote() {
  try {
    const draft = readForm('quotes');
    validateHeader(draft, 'quotes');
    const lines = normalizeLines(draft.lines);
    const summary = summarizeLines(lines);
    const content = `<header><h1>QUE TAL POLO</h1><div>Cotización comercial</div></header>
      <div class="meta"><span><b>Cliente:</b> ${escapeHtml(draft.client)}</span><span><b>Fecha:</b> ${escapeHtml(draft.date)}</span><span><b>Vigencia:</b> ${Number(draft.validity)} días</span></div>
      <h2>Detalle de la propuesta</h2><table><thead><tr><th>#</th><th>Producto / diseño</th><th class="number">Cantidad</th><th class="number">Precio unitario</th><th class="number">Importe</th></tr></thead><tbody>${documentLineRows(lines)}</tbody></table>
      <div class="meta"><span><b>Unidades:</b> ${summary.quantity}</span><span><b>Total:</b> ${formatMoney(summary.total)}</span></div>
      <p class="note">Esta propuesta se preparó con los productos, costos, diseños y parámetros ingresados para calcular los precios. Está sujeta a confirmación del diseño y disponibilidad antes de producir.</p>
      <footer>Pedidos y consultas · WhatsApp ${businessPhone}</footer>`;
    printDocument(`Cotización · ${draft.client}`, content);
    setMessage($('#appMessage'), 'Cotización lista para imprimir o guardar como PDF.', 'success');
  } catch (error) {
    setMessage($('#appMessage'), error.message, 'error');
  }
}

function generateSaleReceipt() {
  try {
    const draft = readForm('quickSales');
    validateHeader(draft, 'quickSales');
    const lines = normalizeLines(draft.lines);
    const summary = summarizeLines(lines);
    const content = `<header><h1>QUE TAL POLO</h1><div>Comprobante interno de venta</div><small>No reemplaza una boleta electrónica tributaria</small></header>
      <div class="meta"><span><b>Fecha:</b> ${escapeHtml(draft.date)}</span><span><b>Cliente:</b> ${escapeHtml(draft.client || 'Venta general')}</span><span><b>Pago:</b> ${escapeHtml(draft.payment)}</span></div>
      <table><thead><tr><th>#</th><th>Producto / diseño</th><th class="number">Cantidad</th><th class="number">Precio unitario</th><th class="number">Importe</th></tr></thead><tbody>${documentLineRows(lines)}</tbody></table>
      <div class="meta"><span><b>Total de unidades:</b> ${summary.quantity}</span><span><b>Total:</b> ${formatMoney(summary.total)}</span></div>
      <p class="note">Comprobante generado desde el portal. No se guarda en el historial de ventas ni actualiza existencias del inventario de escritorio.</p>
      <footer>Contacto: ${businessPhone}<br>Gracias por tu compra</footer>`;
    printDocument('Comprobante interno de venta', content);
    setMessage($('#appMessage'), 'Comprobante listo para imprimir o guardar como PDF.', 'success');
  } catch (error) {
    setMessage($('#appMessage'), error.message, 'error');
  }
}

function renderPreview() {
  const sizes = garmentMeasurements[selectedCut];
  const selected = sizes.find((item) => item.size === selectedSize) || sizes[0];
  const normalRows = garmentMeasurements.Normal.map((item) => `<tr><td>${item.size}</td><td>${item.width} cm</td><td>${item.length} cm</td><td>${item.sleeve} cm</td></tr>`).join('');
  const oversizeRows = garmentMeasurements.Oversize.map((item) => `<tr><td>${item.size}</td><td>${item.width} cm</td><td>${item.length} cm</td><td>${item.sleeve} cm</td></tr>`).join('');
  const dtfRows = dtfSizeReference.map((item) => `<tr><td>${item.size}</td><td>${item.width} cm</td><td>${item.height} cm</td></tr>`).join('');
  return `<section class="panel">
    <p class="eyebrow">Guía de tallas y personalización</p><h1>Preview de la prenda</h1>
    <div class="preview-controls">
      <div><span class="field-title">Corte</span><div class="choice-row">${Object.keys(garmentMeasurements).map((cut) => `<button class="choice-button ${cut === selectedCut ? 'selected' : ''}" type="button" data-action="selectCut" data-cut="${cut}">${cut}</button>`).join('')}</div></div>
      <div><span class="field-title">Talla · ${selectedCut}</span><div class="choice-row">${sizes.map((item) => `<button class="choice-button ${item.size === selected.size ? 'selected' : ''}" type="button" data-action="selectSize" data-size="${item.size}" aria-pressed="${item.size === selected.size}">${item.size}</button>`).join('')}</div></div>
    </div>
    <div class="preview-hero"><div class="preview-art">
      <svg viewBox="0 0 600 440" role="img" aria-label="Diagrama referencial de polera con medidas de ancho, largo de prenda y largo de manga">
        <defs><linearGradient id="shirtFill" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e8edf4"/></linearGradient><marker id="measureArrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto-start-reverse"><path d="M0 0 8 4 0 8z" fill="#c99a18"/></marker></defs>
        <path d="M166 50 204 31q26 30 52 0l38 19 82 44-37 65-38-20v215H159V139l-38 20-37-65z" fill="url(#shirtFill)" stroke="#697386" stroke-width="4" stroke-linejoin="round"/>
        <path d="M204 31q2 40 26 45 24-5 26-45" fill="none" stroke="#697386" stroke-width="4"/><path d="M159 139v215m144-215v215M121 159l18-29m180 29-18-29" fill="none" stroke="#c1c9d5" stroke-width="2"/>
        <line x1="166" y1="285" x2="296" y2="285" stroke="#c99a18" stroke-width="2" marker-start="url(#measureArrow)" marker-end="url(#measureArrow)"/>
        <line x1="323" y1="143" x2="323" y2="350" stroke="#c99a18" stroke-width="2" marker-start="url(#measureArrow)" marker-end="url(#measureArrow)"/>
        <line x1="112" y1="117" x2="157" y2="151" stroke="#c99a18" stroke-width="2" marker-start="url(#measureArrow)" marker-end="url(#measureArrow)"/>
        <text x="385" y="120" fill="#6f5310" font-size="13" font-family="system-ui,sans-serif" font-weight="700">ANCHO DE LA PRENDA</text><text x="385" y="146" fill="#14213d" font-size="21" font-family="system-ui,sans-serif" font-weight="800">${selected.width} cm</text>
        <text x="385" y="210" fill="#6f5310" font-size="13" font-family="system-ui,sans-serif" font-weight="700">LARGO DE LA PRENDA</text><text x="385" y="236" fill="#14213d" font-size="21" font-family="system-ui,sans-serif" font-weight="800">${selected.length} cm</text>
        <text x="385" y="300" fill="#6f5310" font-size="13" font-family="system-ui,sans-serif" font-weight="700">LARGO DE MANGA</text><text x="385" y="326" fill="#14213d" font-size="21" font-family="system-ui,sans-serif" font-weight="800">${selected.sleeve} cm</text>
      </svg>
    </div><div class="preview-copy"><span class="eyebrow">Adulto · corte ${selectedCut}</span><h2>Talla ${selected.size}</h2><p class="muted">Medidas de la prenda extendida. El dibujo es referencial y no está a escala.</p>
      <div class="measurement-cards"><div><small>ANCHO DE LA PRENDA</small><b>${selected.width} cm</b></div><div><small>LARGO DE LA PRENDA</small><b>${selected.length} cm</b></div><div><small>LARGO DE MANGA</small><b>${selected.sleeve} cm</b></div></div>
    </div></div>
  </section>
  <section class="panel"><h2>Principios de diseño para estampados</h2><div class="principle-grid">
    <article><b>Jerarquía visual</b><span>Prioriza el elemento principal y evita competir con demasiados detalles.</span></article>
    <article><b>Alineación y equilibrio</b><span>Ubica el diseño centrado y conserva una distribución visual equilibrada.</span></article>
    <article><b>Proporción y área segura</b><span>Respeta las dimensiones de impresión y deja espacio alrededor de costuras y bordes.</span></article>
    <article><b>Contraste y legibilidad</b><span>Elige colores distinguibles del tono de la prenda y textos fáciles de leer.</span></article>
  </div></section>
  <section class="panel"><h2>Medidas de adulto · corte Normal</h2>${measurementTable(normalRows)}</section>
  <section class="panel"><h2>Medidas de adulto · corte Oversize</h2>${measurementTable(oversizeRows)}</section>
  <section class="notice"><b>Medidas de niño:</b> pendientes de registrar. No se muestran valores estimados.</section>
  <section class="panel"><h2>Referencia de dimensiones DTF</h2><p class="muted">Estas son medidas del diseño DTF, no las medidas físicas de la prenda.</p>${dtfTable(dtfRows)}</section>`;
}

function measurementTable(rows) {
  return `<div class="table-wrap"><table><thead><tr><th>Talla</th><th>ANCHO DE LA PRENDA</th><th>LARGO DE LA PRENDA</th><th>LARGO DE MANGA</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function dtfTable(rows) {
  return `<div class="table-wrap"><table><thead><tr><th>Talla</th><th>Ancho DTF</th><th>Alto DTF</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function renderView() {
  $$('.tab-button').forEach((button) => {
    const active = button.dataset.view === activeView;
    button.classList.toggle('active', active);
    button.setAttribute('aria-current', active ? 'page' : 'false');
  });
  const content = $('#appContent');
  if (activeView === 'preview') content.innerHTML = renderPreview();
  else content.innerHTML = renderEntryView(activeView);
  setMessage($('#appMessage'), '');
}

function changeLineCollection(kind, action, lineIndex, designIndex) {
  const draft = kind === 'quotes' ? quoteDraft : saleDraft;
  if (action === 'addLine') {
    readForm(kind);
    draft.lines.push(emptyLine());
  } else {
    readForm(kind);
    const line = draft.lines[lineIndex];
    if (!line) return;
    if (action === 'removeLine') {
      draft.lines.splice(lineIndex, 1);
      if (!draft.lines.length) draft.lines.push(emptyLine());
    } else if (action === 'addDesign') {
      line.designs.push({ name: `Diseño ${line.designs.length + 1}`, width: '', height: '' });
    } else if (action === 'removeDesign') {
      line.designs.splice(designIndex, 1);
    }
  }
  renderView();
}

function handleAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action } = button.dataset;
  if (action === 'signOut') {
    authClient.auth.signOut().then(({ error }) => {
      if (error) setMessage($('#appMessage'), error.message, 'error');
    }).catch((error) => setMessage($('#appMessage'), error.message, 'error'));
    return;
  }
  if (action === 'selectCut') {
    selectedCut = button.dataset.cut;
    if (!garmentMeasurements[selectedCut].some((item) => item.size === selectedSize)) {
      selectedSize = garmentMeasurements[selectedCut][0].size;
    }
    renderView();
    return;
  }
  if (action === 'selectSize') {
    selectedSize = button.dataset.size;
    renderView();
    return;
  }
  if (action === 'applySuggestedPrice') {
    const kind = activeView;
    const draft = readForm(kind);
    const index = Number(button.dataset.line);
    const line = draft.lines[index];
    if (!line) return;
    const result = calculateSuggestedPrice(line, pricingSettings);
    if (!result.valid) {
      setMessage($('#appMessage'), result.message, 'error');
      return;
    }
    line.unitPrice = String(result.unitPrice);
    renderView();
    setMessage($('#appMessage'), `Se aplicó el precio sugerido de ${formatMoney(result.unitPrice)}.`, 'success');
    return;
  }
  if (['addLine', 'removeLine', 'addDesign', 'removeDesign'].includes(action)) {
    const kind = button.dataset.kind || (activeView === 'quickSales' ? 'quickSales' : 'quotes');
    changeLineCollection(kind, action, Number(button.dataset.line), Number(button.dataset.design));
    return;
  }
  if (action === 'printQuote') generateQuote();
  if (action === 'printSale') generateSaleReceipt();
}

async function initialize() {
  if (!supabaseUrl || !supabaseKey) {
    $('#configView').hidden = false;
    return;
  }

  try {
    authClient = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    const { data, error } = await authClient.auth.getSession();
    if (error) throw error;
    if (data.session) showPortal(data.session.user);
    else showLogin();

    authClient.auth.onAuthStateChange((_event, session) => {
      if (session) showPortal(session.user);
      else showLogin();
    });
  } catch (error) {
    showLogin(`No se pudo iniciar el acceso seguro: ${error.message}`);
  }
}

$('#loginForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!authClient) {
    showLogin('El servicio de autenticación no está configurado.');
    return;
  }
  const button = $('button[type="submit"]', event.currentTarget);
  button.disabled = true;
  setMessage($('#authMessage'), 'Verificando acceso...');
  try {
    const { error } = await authClient.auth.signInWithPassword({
      email: $('#loginEmail').value.trim(),
      password: $('#loginPassword').value,
    });
    if (error) throw error;
  } catch (error) {
    setMessage($('#authMessage'), `No se pudo iniciar sesión: ${error.message}`, 'error');
  } finally {
    button.disabled = false;
  }
});

$('#portalView').addEventListener('click', (event) => {
  const tab = event.target.closest('[data-view]');
  if (tab) {
    if (activeView === 'quotes' || activeView === 'quickSales') readForm(activeView);
    activeView = tab.dataset.view;
    renderView();
    return;
  }
  handleAction(event);
});

$('#portalView').addEventListener('input', (event) => {
  if (!['quotes', 'quickSales'].includes(activeView)) return;
  if (!event.target.matches('.pricing-field, .line-cost, .design-width, .design-height')) return;
  refreshPriceSuggestions(activeView, event.target);
});

initialize();
