const router = require('express').Router();
const Category = require('../models/Category');
const { authenticate, authorize } = require('../middleware/auth');
const { extractSkuPrefix, resolveSku } = require('../utils/skuParser');

const MANAGERS = ['super_admin', 'admin'];

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ prefix: 1 });
    res.json({ success: true, data: categories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authorize(...MANAGERS), async (req, res) => {
  try {
    const { name, prefix, description } = req.body;
    if (!name || !prefix) {
      return res.status(400).json({ success: false, message: 'Nombre y prefijo requeridos' });
    }

    const category = await Category.create({ name, prefix: String(prefix), description: description || '' });
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'El prefijo ya está en uso' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/:id', authorize(...MANAGERS), async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Categoría no encontrada' });
    }
    res.json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', authorize(...MANAGERS), async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Categoría no encontrada' });
    }
    res.json({ success: true, message: 'Categoría eliminada' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/resolve-sku/:sku', async (req, res) => {
  try {
    const normalizedSku = resolveSku(req.params.sku);
    if (!normalizedSku) {
      return res.status(400).json({
        success: false,
        message: 'Código inválido: el barcode debe tener 0 + 6 dígitos (ej. 0123456)',
      });
    }

    const prefix = extractSkuPrefix(normalizedSku);
    const category = await Category.findOne({ prefix, isActive: true });
    if (!category) {
      return res.status(404).json({
        success: false,
        message: `No existe categoría con prefijo "${prefix}"`,
        prefix,
      });
    }

    res.json({ success: true, data: { sku: normalizedSku, prefix, category } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
