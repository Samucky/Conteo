const router = require('express').Router();
const Area = require('../models/Area');
const { authenticate, authorize } = require('../middleware/auth');

const MANAGERS = ['super_admin', 'admin'];

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const areas = await Area.find({ isActive: true }).sort({ name: 1 });
    res.json({ success: true, data: areas });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authorize(...MANAGERS), async (req, res) => {
  try {
    const { name, code, description } = req.body;
    if (!name || !code) {
      return res.status(400).json({ success: false, message: 'Nombre y código requeridos' });
    }

    const area = await Area.create({
      name,
      code: code.toUpperCase(),
      description: description || '',
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, data: area });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'El código de área ya existe' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/:id', authorize(...MANAGERS), async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.code) updates.code = updates.code.toUpperCase();

    const area = await Area.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!area) {
      return res.status(404).json({ success: false, message: 'Área no encontrada' });
    }
    res.json({ success: true, data: area });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', authorize(...MANAGERS), async (req, res) => {
  try {
    const area = await Area.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!area) {
      return res.status(404).json({ success: false, message: 'Área no encontrada' });
    }
    res.json({ success: true, message: 'Área eliminada' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
