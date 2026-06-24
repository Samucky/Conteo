const router = require('express').Router();
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/', authorize('super_admin', 'admin'), async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === 'admin') {
      filter.createdBy = req.user._id;
      filter.role = 'user';
    }
    const users = await User.find(filter)
      .select('-password')
      .populate('assignedArea', 'name code')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authorize('super_admin', 'admin'), async (req, res) => {
  try {
    const { name, email, password, role, assignedArea } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Nombre, email y contraseña requeridos' });
    }

    let userRole = role || 'user';
    if (req.user.role === 'admin') {
      userRole = 'user';
    } else if (!['admin', 'user'].includes(userRole)) {
      userRole = 'admin';
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'El email ya está registrado' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: userRole,
      assignedArea: userRole === 'user' ? assignedArea || null : null,
      createdBy: req.user._id,
    });

    const populated = await User.findById(user._id)
      .select('-password')
      .populate('assignedArea', 'name code');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/:id/assign-area', authorize('super_admin', 'admin'), async (req, res) => {
  try {
    const { assignedArea } = req.body;
    const user = await User.findById(req.params.id);

    if (!user || user.role !== 'user') {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    if (req.user.role === 'admin' && user.createdBy?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'No puedes modificar este usuario' });
    }

    user.assignedArea = assignedArea || null;
    await user.save();

    const populated = await User.findById(user._id)
      .select('-password')
      .populate('assignedArea', 'name code');

    res.json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/:id/toggle-active', authorize('super_admin', 'admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }

    if (req.user.role === 'admin' && user.createdBy?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'No puedes modificar este usuario' });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({ success: true, data: { id: user._id, isActive: user.isActive } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
