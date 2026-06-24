const ExcelJS = require('exceljs');
const CountRecord = require('../models/CountRecord');
const CountSession = require('../models/CountSession');

const MOVEMENT_LABELS = {
  conteo: 'Conteo',
  robo: 'Robo',
  venta: 'Venta',
  registro: 'Registro',
};

const generateMonthlyReport = async ({ year, month, areaId }) => {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59, 999);

  const sessionFilter = {
    date: { $gte: startDate, $lte: endDate },
  };
  if (areaId) sessionFilter.area = areaId;

  const sessions = await CountSession.find(sessionFilter).select('_id countNumber date');
  const sessionMap = new Map(sessions.map((s) => [s._id.toString(), s]));

  const records = await CountRecord.find({
    session: { $in: sessions.map((s) => s._id) },
  })
    .sort({ recordedAt: 1 })
    .lean();

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistema de Auditoría de Inventario';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Reporte Mensual');

  sheet.columns = [
    { header: 'Fecha', key: 'fecha', width: 14 },
    { header: 'Hora del conteo', key: 'horaConteo', width: 16 },
    { header: 'SKU', key: 'sku', width: 18 },
    { header: 'Categoría', key: 'categoria', width: 20 },
    { header: 'Cantidad', key: 'cantidad', width: 12 },
    { header: 'Tipo de Movimiento', key: 'tipoMovimiento', width: 20 },
    { header: 'Usuario', key: 'usuario', width: 22 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A1A2E' } };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

  records.forEach((record) => {
    const session = sessionMap.get(record.session.toString());
    const recordedAt = new Date(record.recordedAt);

    sheet.addRow({
      fecha: recordedAt.toLocaleDateString('es-MX'),
      horaConteo: session?.countNumber || '-',
      sku: record.sku,
      categoria: record.categoryName,
      cantidad: record.countedQuantity,
      tipoMovimiento: MOVEMENT_LABELS[record.movementType] || record.movementType,
      usuario: record.userName,
    });
  });

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber > 1) {
      row.alignment = { vertical: 'middle' };
      row.getCell('cantidad').alignment = { horizontal: 'center' };
      row.getCell('horaConteo').alignment = { horizontal: 'center' };
    }
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return buffer;
};

module.exports = { generateMonthlyReport };
