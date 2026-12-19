const express = require('express');
const {
  register,
  login,
  getMe,
  getAuthConfig,
  listUsers,
  updateUser,
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  registerValidator,
  loginValidator,
  updateUserValidator,
} = require('../validators/authValidators');

const router = express.Router();

router.get('/config', getAuthConfig);
router.post('/register', registerValidator, validate, register);
router.post('/login', loginValidator, validate, login);
router.get('/me', protect, getMe);
router.get('/users', protect, listUsers);
router.patch('/users/:id', protect, authorize('admin'), updateUserValidator, validate, updateUser);

module.exports = router;
