/**
 * Normaliza el código escaneado:
 * - El código de barras empieza con 0
 * - Se omite el primer dígito y se usan los siguientes 6 como SKU
 * Ejemplo: 0123456 → 123456
 */
const normalizeBarcodeFromScan = (raw) => {
  if (!raw || typeof raw !== 'string') return null;

  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7) return null;

  return digits.slice(1, 7);
};

/**
 * Prefijo de categoría = primer dígito del SKU de 6 dígitos.
 * Ejemplo: 123456 → prefijo "1"
 */
const extractSkuPrefix = (sku) => {
  if (!sku || typeof sku !== 'string') return null;

  const cleaned = sku.trim();
  if (/^\d{6}$/.test(cleaned)) return cleaned.charAt(0);

  const normalized = normalizeBarcodeFromScan(cleaned);
  if (normalized) return normalized.charAt(0);

  const match = cleaned.match(/^(\d)/);
  return match ? match[1] : null;
};

const resolveSkuFromScan = (raw) => {
  const normalized = normalizeBarcodeFromScan(raw);
  if (!normalized) return { normalized: null, prefix: null };
  return { normalized, prefix: normalized.charAt(0) };
};

const findCategoryBySku = async (sku, Category) => {
  const prefix = extractSkuPrefix(sku);
  if (!prefix) return null;

  const category = await Category.findOne({ prefix, isActive: true });
  return category;
};

const resolveSku = (input) => {
  if (!input || typeof input !== 'string') return null;

  const fromScan = normalizeBarcodeFromScan(input);
  if (fromScan) return fromScan;

  const digits = input.replace(/\D/g, '');
  if (/^\d{6}$/.test(digits)) return digits;

  return null;
};

module.exports = {
  normalizeBarcodeFromScan,
  extractSkuPrefix,
  resolveSkuFromScan,
  resolveSku,
  findCategoryBySku,
};
