import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSuggestedPrice,
  defaultPricingSettings,
  garmentMeasurements,
  normalizeLines,
  summarizeLines,
  escapeHtml,
} from './core.js';

test('normalizes manual lines and calculates only the entered sales total', () => {
  const lines = normalizeLines([
    { description: 'Polo adulto', color: 'Negro', size: 'M', quantity: '2', unitPrice: '35', designs: [] },
    { description: 'Polo oversize', size: 'L', quantity: 1, unitPrice: 48.5, designs: [] },
  ]);
  assert.deepEqual(summarizeLines(lines), { quantity: 3, total: 118.5 });
});

test('rejects invalid quote quantities, prices, and incomplete design dimensions', () => {
  assert.throws(() => normalizeLines([{ description: 'Polo', quantity: 0, unitPrice: 10 }]), /cantidad/);
  assert.throws(() => normalizeLines([{ description: 'Polo', quantity: 1, unitPrice: '' }]), /precio unitario/);
  assert.throws(() => normalizeLines([{ description: 'Polo', quantity: 1, unitPrice: -1 }]), /precio/);
  assert.throws(() => normalizeLines([{ description: 'Polo', quantity: 1, unitPrice: 10, designs: [{ name: 'Logo', width: 0, height: 12 }] }]), /ancho y alto/);
});

test('suggests a sale price using desktop DTF, waste, margin, and commission rules', () => {
  const result = calculateSuggestedPrice({
    poloCost: '18',
    designs: [{ width: '14', height: '14' }, { width: '10', height: '20' }],
  }, {
    ...defaultPricingSettings,
    laborCost: '2',
    packagingCost: '1.5',
    otherCost: '0.5',
  });

  assert.equal(result.valid, true);
  assert.ok(Math.abs(result.dtfCost - 1.2658344827586208) < 1e-10);
  assert.ok(Math.abs(result.unitCost - 23.26583448275862) < 1e-10);
  assert.equal(result.unitPrice, 41.2);
  assert.ok(Math.abs(result.profit - 16.492165517241382) < 1e-10);
});

test('does not suggest a price when design measurements or margin inputs are invalid', () => {
  const incompleteDesign = calculateSuggestedPrice({
    poloCost: '18',
    designs: [{ width: '', height: '14' }],
  }, defaultPricingSettings);
  const excessiveMargin = calculateSuggestedPrice({
    poloCost: '18',
    designs: [],
  }, { ...defaultPricingSettings, marginPercent: '96.5' });

  assert.equal(incompleteDesign.valid, false);
  assert.match(incompleteDesign.message, /diseño 1/);
  assert.equal(excessiveMargin.valid, false);
  assert.match(excessiveMargin.message, /sumar menos de 100/);
});

test('keeps the provided adult garment measurements by cut', () => {
  assert.deepEqual(garmentMeasurements.Normal, [
    { size: 'S', width: 48.5, length: 69, sleeve: 18.5 },
    { size: 'M', width: 52, length: 71.5, sleeve: 19.5 },
    { size: 'L', width: 54.5, length: 74, sleeve: 20.5 },
    { size: 'XL', width: 57, length: 76.5, sleeve: 21.5 },
    { size: '2XL', width: 63, length: 76.5, sleeve: 23 },
    { size: '3XL', width: 66, length: 79, sleeve: 24 },
    { size: '4XL', width: 69, length: 81.5, sleeve: 25 },
    { size: '5XL', width: 72, length: 84, sleeve: 26 },
  ]);
  assert.deepEqual(garmentMeasurements.Oversize, [
    { size: 'S', width: 56, length: 74, sleeve: 19 },
    { size: 'M', width: 60, length: 76, sleeve: 20 },
    { size: 'L', width: 62, length: 78, sleeve: 21 },
  ]);
});

test('escapes user text before including it in printable HTML', () => {
  assert.equal(escapeHtml('<Polo "M">'), '&lt;Polo &quot;M&quot;&gt;');
});
