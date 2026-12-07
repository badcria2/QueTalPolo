export const garmentMeasurements = {
  Normal: [
    { size: 'S', width: 48.5, length: 69, sleeve: 18.5 },
    { size: 'M', width: 52, length: 71.5, sleeve: 19.5 },
    { size: 'L', width: 54.5, length: 74, sleeve: 20.5 },
    { size: 'XL', width: 57, length: 76.5, sleeve: 21.5 },
    { size: '2XL', width: 63, length: 76.5, sleeve: 23 },
    { size: '3XL', width: 66, length: 79, sleeve: 24 },
    { size: '4XL', width: 69, length: 81.5, sleeve: 25 },
    { size: '5XL', width: 72, length: 84, sleeve: 26 },
  ],
  Oversize: [
    { size: 'S', width: 56, length: 74, sleeve: 19 },
    { size: 'M', width: 60, length: 76, sleeve: 20 },
    { size: 'L', width: 62, length: 78, sleeve: 21 },
  ],
};

export const dtfSizeReference = [
  { size: '4', width: 18, height: 20 },
  { size: '16', width: 20, height: 23 },
  { size: 'S', width: 23, height: 28 },
  { size: 'M', width: 28, height: 35 },
  { size: 'L', width: 30, height: 38 },
];

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

export function normalizeQuoteCatalog(rows) {
  if (!Array.isArray(rows)) throw new Error('El catálogo de cotizaciones no tiene un formato válido.');
  const seen = new Set();
  return rows.map((row, index) => {
    const variant = {
      id: String(row.id ?? '').trim(),
      modelo: String(row.modelo ?? '').trim(),
      gramaje: String(row.gramaje ?? '').trim(),
      corte: String(row.corte ?? '').trim(),
      color: String(row.color ?? '').trim(),
      talla: String(row.talla ?? '').trim(),
      costo: Number(row.costo),
    };
    if (!variant.id || !variant.modelo || !variant.gramaje || !variant.corte || !variant.color || !variant.talla) {
      throw new Error(`La variante ${index + 1} del catálogo tiene campos vacíos.`);
    }
    if (!Number.isFinite(variant.costo) || variant.costo < 0) {
      throw new Error(`El costo de la variante ${index + 1} no es válido.`);
    }
    const key = [variant.modelo, variant.gramaje, variant.corte, variant.color, variant.talla]
      .map((value) => value.toLocaleLowerCase().trim())
      .join('\u0000');
    if (seen.has(key)) throw new Error(`El catálogo contiene una variante duplicada: ${formatVariantLabel(variant)}.`);
    seen.add(key);
    return variant;
  });
}

export function formatVariantLabel(variant) {
  return [
    variant.modelo,
    variant.gramaje,
    `Corte ${variant.corte}`,
    variant.color,
    `Talla ${variant.talla}`,
  ].filter(Boolean).join(' · ');
}

export function normalizePricingSettings(row) {
  if (!row || typeof row !== 'object') throw new Error('Falta la configuración de precios para cotizar.');
  const settings = {
    dtfMeterCost: Number(row.dtf_meter_cost),
    rollWidth: Number(row.roll_width_cm),
    wastePercent: Number(row.waste_percent),
    commissionPercent: Number(row.commission_percent),
    marginPercent: Number(row.margin_percent),
    laborCost: Number(row.labor_cost),
    packagingCost: Number(row.packaging_cost),
    otherCost: Number(row.other_cost),
  };
  for (const [field, value] of Object.entries(settings)) {
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`El parámetro ${field} de la configuración de precios no es válido.`);
    }
  }
  if (settings.rollWidth <= 0) throw new Error('El ancho del rollo DTF debe ser mayor a cero.');
  if (settings.marginPercent + settings.commissionPercent >= 100) {
    throw new Error('El margen y la comisión/impuesto deben sumar menos de 100%.');
  }
  return settings;
}

export function calculateSuggestedPrice(line, settings) {
  const invalid = (message) => ({ valid: false, message });
  const values = {};
  const fields = {
    poloCost: 'costo base del polo',
    dtfMeterCost: 'costo del metro DTF',
    rollWidth: 'ancho del rollo DTF',
    wastePercent: 'porcentaje de merma',
    commissionPercent: 'comisión e impuesto',
    marginPercent: 'margen',
    laborCost: 'mano de obra',
    packagingCost: 'empaque',
    otherCost: 'otros costos',
  };

  for (const [field, label] of Object.entries(fields)) {
    const raw = String(field === 'poloCost' ? line.poloCost : settings[field] ?? '').trim();
    if (!raw) return invalid(`Ingresa el ${label} para calcular el precio sugerido.`);
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0) {
      return invalid(`El ${label} debe ser un número válido igual o mayor a cero.`);
    }
    values[field] = value;
  }

  if (values.rollWidth <= 0) {
    return invalid('El ancho del rollo DTF debe ser mayor a cero.');
  }
  if (values.marginPercent + values.commissionPercent >= 100) {
    return invalid('El margen y la comisión/impuesto deben sumar menos de 100%.');
  }

  let totalDesignArea = 0;
  const designs = Array.isArray(line.designs) ? line.designs : [];
  for (const [index, design] of designs.entries()) {
    const width = Number(design.width);
    const height = Number(design.height);
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
      return invalid(`Completa ancho y alto válidos para el diseño ${index + 1}.`);
    }
    totalDesignArea += width * height;
  }

  const dtfCost = totalDesignArea
    * values.dtfMeterCost / (values.rollWidth * 100)
    * (1 + values.wastePercent / 100);
  const unitCost = values.poloCost + dtfCost + values.laborCost + values.packagingCost + values.otherCost;
  const margin = values.marginPercent / 100;
  const commissionRate = values.commissionPercent / 100;
  const unitPrice = Math.ceil((unitCost / (1 - margin - commissionRate) - 1e-9) * 10) / 10;
  const commission = unitPrice * commissionRate;

  return {
    valid: true,
    poloCost: values.poloCost,
    dtfCost,
    laborCost: values.laborCost,
    packagingCost: values.packagingCost,
    otherCost: values.otherCost,
    unitCost,
    unitPrice,
    commission,
    profit: unitPrice - commission - unitCost,
  };
}

export function normalizeLines(lines) {
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new Error('Agrega al menos un producto.');
  }

  return lines.map((line, index) => {
    const description = String(line.description || '').trim();
    const quantity = Number(line.quantity);
    if (String(line.unitPrice ?? '').trim() === '') {
      throw new Error(`Escribe el precio unitario de la línea ${index + 1}.`);
    }
    const unitPrice = Number(line.unitPrice);
    if (!description) throw new Error(`Escribe el producto o detalle de la línea ${index + 1}.`);
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error(`La cantidad de la línea ${index + 1} debe ser un entero mayor que cero.`);
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new Error(`El precio de la línea ${index + 1} debe ser cero o mayor.`);
    }

    const designs = (line.designs || []).map((design, designIndex) => {
      const name = String(design.name || '').trim();
      const width = Number(design.width);
      const height = Number(design.height);
      if (!name) throw new Error(`Escribe el nombre del diseño ${designIndex + 1} de la línea ${index + 1}.`);
      if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
        throw new Error(`Completa ancho y alto válidos para el diseño ${designIndex + 1} de la línea ${index + 1}.`);
      }
      return { name, width, height };
    });

    return {
      description,
      color: String(line.color || '').trim(),
      size: String(line.size || '').trim(),
      quantity,
      unitPrice,
      designs,
      total: quantity * unitPrice,
    };
  });
}

export function summarizeLines(lines) {
  return lines.reduce((summary, line) => ({
    quantity: summary.quantity + line.quantity,
    total: summary.total + line.total,
  }), { quantity: 0, total: 0 });
}

export function formatMoney(value) {
  return `S/ ${Number(value).toFixed(2)}`;
}
