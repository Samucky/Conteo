const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const { generateMonthlyReport } = require('../services/reportService');

router.use(authenticate);
router.use(authorize('super_admin', 'admin'));

router.get('/monthly', async (req, res) => {
  try {
    const now = new Date();
    const year = parseInt(req.query.year, 10) || now.getFullYear();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;
    const areaId = req.query.area || null;

    const buffer = await generateMonthlyReport({ year, month, areaId });

    const filename = `reporte_inventario_${year}_${String(month).padStart(2, '0')}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(Buffer.from(buffer));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
