const router = require('express').Router();
const Product = require('../models/Product');
const Category = require('../models/Category');
const { authenticate, authorize } = require('../middleware/auth');
const { findCategoryBySku, resolveSku } = require('../utils/skuParser');

const MANAGERS = ['super_admin', 'admin'];
const ALL_ROLES = ['super_admin', 'admin', 'user'];

router.use(authenticate);

const resolveAreaFilter = (user, queryArea) => {
  if (user.role === 'user') {
    return user.assignedArea?._id || user.assignedArea || null;
  }
  return queryArea || null;
};

router.get('/', async (req, res) => {
  try {
    const filter = { isActive: true };
    const areaId = resolveAreaFilter(req.user, req.query.area);
    if (areaId) filter.area = areaId;
    else if (req.user.role === 'user') {
      return res.status(403).json({ success: false, message: 'No tienes área asignada' });
    }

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
      return res.status(400).json({ success: false, message: 'SKU inválido' });
    }

    const filter = { sku: normalizedSku, isActive: true };
    const areaId = resolveAreaFilter(req.user, req.query.area);
    if (areaId) filter.area = areaId;
    else if (req.user.role === 'user') {
      return res.status(403).json({ success: false, message: 'No tienes área asignada' });
    }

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

router.post('/', authorize(...ALL_ROLES), async (req, res) => {
  try {
    const { sku, name, expectedStock, area } = req.body;

    if (!sku || !name) {
      return res.status(400).json({ success: false, message: 'SKU y nombre requeridos' });
    }

    const normalizedSku = resolveSku(sku);
    if (!normalizedSku) {
      return res.status(400).json({ success: false, message: 'Código inválido (0 + 6 dígitos)' });
    }

    const category = await findCategoryBySku(normalizedSku, Category);
    if (!category) {
      return res.status(400).json({ success: false, message: 'Categoría no encontrada para el prefijo del SKU' });
    }

    let targetArea = area;
    if (req.user.role === 'user') {
      targetArea = req.user.assignedArea?._id || req.user.assignedArea;
      if (!targetArea) {
        return res.status(403).json({ success: false, message: 'No tienes área asignada' });
      }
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

router.patch('/:id', authorize(...MANAGERS), async (req, res) => {
  try {
    const { name, expectedStock } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (expectedStock !== undefined) updates.expectedStock = expectedStock;

    const product = await Product.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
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

router.delete('/:id', authorize(...MANAGERS), async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Producto no encontrado' });
    }
    res.json({ success: true, message: 'Producto eliminado del inventario' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
