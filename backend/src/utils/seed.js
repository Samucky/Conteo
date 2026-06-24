require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Area = require('../models/Area');
const Category = require('../models/Category');

const connectDB = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
};

const seed = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Area.deleteMany({}),
    Category.deleteMany({}),
  ]);

  const superAdmin = await User.create({
    name: 'Super Admin',
    email: 'superadmin@conteo.com',
    password: 'admin123',
    role: 'super_admin',
  });

  const admin = await User.create({
    name: 'Admin Tienda',
    email: 'admin@conteo.com',
    password: 'admin123',
    role: 'admin',
    createdBy: superAdmin._id,
  });

  const areas = await Area.insertMany([
    { name: 'Área 1 - Bodega Principal', code: 'A1', description: 'Bodega principal', createdBy: superAdmin._id },
    { name: 'Área 2 - Exhibición', code: 'A2', description: 'Piso de ventas', createdBy: superAdmin._id },
  ]);

  await Category.insertMany([
    { name: 'Herramientas', prefix: '1', description: 'SKUs que inician con 1' },
    { name: 'Bocinas', prefix: '2', description: 'SKUs que inician con 2' },
    { name: 'Termos', prefix: '3', description: 'SKUs que inician con 3' },
  ]);

  await User.create({
    name: 'Operador Inventario',
    email: 'usuario@conteo.com',
    password: 'admin123',
    role: 'user',
    assignedArea: areas[0]._id,
    createdBy: admin._id,
  });

  console.log('Seed completado:');
  console.log('  superadmin@conteo.com / admin123');
  console.log('  admin@conteo.com / admin123');
  console.log('  usuario@conteo.com / admin123');

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
