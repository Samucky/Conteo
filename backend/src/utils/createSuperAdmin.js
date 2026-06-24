require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Category = require('../models/Category');

const SUPER_ADMIN = {
  name: 'Samuel Chim',
  email: 'samuchim10@gmail.com',
  password: 'samuel',
  role: 'super_admin',
};

const DEFAULT_CATEGORIES = [
  { name: 'Herramientas', prefix: '1', description: 'SKUs que inician con 1' },
  { name: 'Bocinas', prefix: '2', description: 'SKUs que inician con 2' },
  { name: 'Termos', prefix: '3', description: 'SKUs que inician con 3' },
];

const run = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('Define MONGODB_URI en backend/.env');
    process.exit(1);
  }

  await mongoose.connect(uri);

  for (const cat of DEFAULT_CATEGORIES) {
    await Category.updateOne({ prefix: cat.prefix }, { $setOnInsert: cat }, { upsert: true });
  }
  console.log('Categorías base verificadas');

  const existing = await User.findOne({ email: SUPER_ADMIN.email.toLowerCase() });

  if (existing) {
    existing.name = SUPER_ADMIN.name;
    existing.password = SUPER_ADMIN.password;
    existing.role = 'super_admin';
    existing.isActive = true;
    await existing.save();
    console.log('Super Admin actualizado:', SUPER_ADMIN.email);
  } else {
    await User.create(SUPER_ADMIN);
    console.log('Super Admin creado:', SUPER_ADMIN.email);
  }

  console.log('Credenciales: samuchim10@gmail.com / samuel');

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
