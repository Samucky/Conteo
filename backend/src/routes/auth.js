const jwt = require('jsonwebtoken');
const User = require('../models/User');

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

const authRoutes = require('express').Router();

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
