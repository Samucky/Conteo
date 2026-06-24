const router = require('express').Router();
const Product = require('../models/Product');
const Category = require('../models/Category');
const { authenticate, authorize } = require('../middleware/auth');
const { findCategoryBySku, resolveSku } = require('../utils/skuParser');

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const filter = { isActive: true };
    if (req.query.area) filter.area = req.query.area;

    const products = await Product.find(filter)
      .populate('category', 'name prefix')
      .populate('area', 'name code')
      .sort({ sku: 1 });

    res.json({ success: true, data: products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/by-sku/:sku', async (req, res) => {
  try {
    const normalizedSku = resolveSku(req.params.sku);
    if (!normalizedSku) {
      return res.status(400).json({ success: false, message: 'SKU inválido (se requieren 6 dígitos tras omitir el primero)' });
    }

    const filter = { sku: normalizedSku, isActive: true };
    if (req.query.area) filter.area = req.query.area;

    const product = await Product.findOne(filter)
      .populate('category', 'name prefix')
      .populate('area', 'name code');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Producto no encontrado' });
    }

    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authorize('super_admin', 'admin', 'user'), async (req, res) => {
  try {
    const { sku, name, expectedStock, area } = req.body;

    if (!sku || !name) {
      return res.status(400).json({ success: false, message: 'SKU y nombre requeridos' });
    }

    const normalizedSku = resolveSku(sku);
    if (!normalizedSku) {
      return res.status(400).json({
        success: false,
        message: 'Código inválido: omite el primer dígito y usa 6 dígitos (ej. 0123456 → 123456)',
      });
    }

    const category = await findCategoryBySku(normalizedSku, Category);

    if (!category) {
      return res.status(400).json({
        success: false,
        message: 'No se pudo determinar la categoría desde el prefijo del SKU',
      });
    }

    let targetArea = area;
    if (req.user.role === 'user') {
      if (!req.user.assignedArea) {
        return res.status(403).json({ success: false, message: 'No tienes área asignada' });
      }
      targetArea = req.user.assignedArea._id || req.user.assignedArea;
    }

    if (!targetArea) {
      return res.status(400).json({ success: false, message: 'Área requerida' });
    }

    const existing = await Product.findOne({ sku: normalizedSku, area: targetArea });
    if (existing) {
      return res.status(409).json({ success: false, message: 'El producto ya existe en esta área' });
    }

    const product = await Product.create({
      sku: normalizedSku,
      name,
      category: category._id,
      area: targetArea,
      expectedStock: expectedStock ?? 0,
      createdBy: req.user._id,
    });

    const populated = await Product.findById(product._id)
      .populate('category', 'name prefix')
      .populate('area', 'name code');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/:id/stock', authorize('super_admin', 'admin'), async (req, res) => {
  try {
    const { expectedStock } = req.body;
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { expectedStock },
      { new: true, runValidators: true }
    ).populate('category', 'name prefix');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Producto no encontrado' });
    }

    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
