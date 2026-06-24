const router = require('express').Router();
const CountSession = require('../models/CountSession');
const CountRecord = require('../models/CountRecord');
const Product = require('../models/Product');
const { authenticate, authorize } = require('../middleware/auth');
const { resolveSku } = require('../utils/skuParser');

const getStartOfDay = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

router.use(authenticate);

router.get('/daily-status', authorize('user', 'admin', 'super_admin'), async (req, res) => {
  try {
    let areaId = req.query.area;
    if (req.user.role === 'user') {
      areaId = req.user.assignedArea?._id || req.user.assignedArea;
      if (!areaId) {
        return res.status(403).json({ success: false, message: 'No tienes área asignada' });
      }
    }

    const today = getStartOfDay();
    const sessions = await CountSession.find({ area: areaId, date: today }).sort({ countNumber: 1 });

    const status = [1, 2, 3].map((num) => {
      const session = sessions.find((s) => s.countNumber === num);
      return {
        countNumber: num,
        status: session?.status || 'pending',
        sessionId: session?._id || null,
        completedAt: session?.completedAt || null,
      };
    });

    res.json({ success: true, data: { date: today, counts: status } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/session/start', authorize('user'), async (req, res) => {
  try {
    const { countNumber } = req.body;
    const areaId = req.user.assignedArea?._id || req.user.assignedArea;

    if (!areaId) {
      return res.status(403).json({ success: false, message: 'No tienes área asignada' });
    }

    if (![1, 2, 3].includes(countNumber)) {
      return res.status(400).json({ success: false, message: 'Número de conteo inválido (1, 2 o 3)' });
    }

    const today = getStartOfDay();

    const previous = await CountSession.findOne({
      area: areaId,
      date: today,
      countNumber: countNumber - 1,
    });

    if (countNumber > 1 && (!previous || previous.status !== 'completed')) {
      return res.status(400).json({
        success: false,
        message: `Debes completar el conteo ${countNumber - 1} antes de iniciar el ${countNumber}`,
      });
    }

    const existing = await CountSession.findOne({ area: areaId, date: today, countNumber });
    if (existing?.status === 'completed') {
      return res.status(400).json({ success: false, message: `El conteo ${countNumber} ya fue completado hoy` });
    }

    let session = existing;
    if (!session) {
      session = await CountSession.create({
        area: areaId,
        user: req.user._id,
        date: today,
        countNumber,
        status: 'in_progress',
      });
    }

    res.json({ success: true, data: session });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/record', authorize('user'), async (req, res) => {
  try {
    const { sessionId, sku, countedQuantity, discrepancyType } = req.body;
    const areaId = req.user.assignedArea?._id || req.user.assignedArea;

    if (!sessionId || !sku || countedQuantity === undefined) {
      return res.status(400).json({ success: false, message: 'Datos incompletos' });
    }

    const session = await CountSession.findById(sessionId);
    if (!session || session.status === 'completed') {
      return res.status(400).json({ success: false, message: 'Sesión de conteo no válida' });
    }

    const normalizedSku = resolveSku(sku);
    if (!normalizedSku) {
      return res.status(400).json({
        success: false,
        message: 'Código inválido: omite el primer dígito y usa 6 dígitos',
      });
    }

    const product = await Product.findOne({ sku: normalizedSku, area: areaId, isActive: true })
      .populate('category', 'name prefix');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Producto no encontrado en tu área' });
    }

    const hasDiscrepancy = countedQuantity < product.expectedStock;

    if (hasDiscrepancy && !['robo', 'venta'].includes(discrepancyType)) {
      return res.status(422).json({
        success: false,
        requiresClassification: true,
        message: 'Discrepancia detectada: debes clasificar como Robo o Venta',
        data: {
          sku: normalizedSku,
          expectedQuantity: product.expectedStock,
          countedQuantity,
          difference: product.expectedStock - countedQuantity,
        },
      });
    }

    const movementType = hasDiscrepancy ? discrepancyType : 'conteo';

    const record = await CountRecord.create({
      session: sessionId,
      product: product._id,
      sku: normalizedSku,
      category: product.category._id,
      categoryName: product.category.name,
      expectedQuantity: product.expectedStock,
      countedQuantity,
      movementType,
      discrepancyType: hasDiscrepancy ? discrepancyType : null,
      user: req.user._id,
      userName: req.user.name,
    });

    res.status(201).json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/session/:id/complete', authorize('user'), async (req, res) => {
  try {
    const session = await CountSession.findById(req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Sesión no encontrada' });
    }

    session.status = 'completed';
    session.completedAt = new Date();
    await session.save();

    res.json({ success: true, data: session });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/session/:id/records', authorize('user', 'admin', 'super_admin'), async (req, res) => {
  try {
    const records = await CountRecord.find({ session: req.params.id })
      .populate('product', 'name sku')
      .sort({ recordedAt: -1 });

    res.json({ success: true, data: records });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
