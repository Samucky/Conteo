const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Category = require('../models/Category');

const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  assignedArea: user.assignedArea,
  isActive: user.isActive,
});

const DEFAULT_CATEGORIES = [
  { name: 'Herramientas', prefix: '1', description: 'SKUs que inician con 1' },
  { name: 'Bocinas', prefix: '2', description: 'SKUs que inician con 2' },
  { name: 'Termos', prefix: '3', description: 'SKUs que inician con 3' },
];

const authRoutes = require('express').Router();

authRoutes.post('/bootstrap', async (req, res) => {
  try {
    const { name, email, password, secret } = req.body;
    const setupSecret = process.env.SETUP_SECRET;
    const hasSuperAdmin = await User.exists({ role: 'super_admin' });

    if (hasSuperAdmin) {
      if (!setupSecret || secret !== setupSecret) {
        return res.status(401).json({ success: false, message: 'Secret de setup inválido' });
      }
    } else if (setupSecret && secret !== setupSecret) {
      return res.status(401).json({ success: false, message: 'Secret de setup inválido' });
    }

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'name, email y password requeridos' });
    }

    for (const cat of DEFAULT_CATEGORIES) {
      await Category.updateOne({ prefix: cat.prefix }, { $setOnInsert: cat }, { upsert: true });
    }

    let user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (user) {
      user.name = name;
      user.password = password;
      user.role = 'super_admin';
      user.isActive = true;
      await user.save();
    } else {
      user = await User.create({
        name,
        email: email.toLowerCase(),
        password,
        role: 'super_admin',
      });
    }

    const populated = await User.findById(user._id).populate('assignedArea', 'name code');
    res.json({ success: true, message: 'Super Admin configurado', user: formatUser(populated) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

authRoutes.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email y contraseña requeridos' });
    }

    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+password')
      .populate('assignedArea', 'name code');

    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Credenciales inválidas' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Credenciales inválidas' });
    }

    const populated = await User.findById(user._id).populate('assignedArea', 'name code');
    res.json({
      success: true,
      token: generateToken(user._id),
      user: formatUser(populated),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

authRoutes.get('/me', require('../middleware/auth').authenticate, async (req, res) => {
  res.json({ success: true, user: formatUser(req.user) });
});

module.exports = authRoutes;
