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
