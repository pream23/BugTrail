const express = require('express');
const {
  listProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createProjectValidator,
  updateProjectValidator,
  projectIdValidator,
} = require('../validators/projectValidators');

const router = express.Router();

router.use(protect);

router.get('/', listProjects);
router.get('/:id', projectIdValidator, validate, getProject);
router.post('/', authorize('admin'), createProjectValidator, validate, createProject);
router.put('/:id', authorize('admin'), updateProjectValidator, validate, updateProject);
router.delete('/:id', authorize('admin'), projectIdValidator, validate, deleteProject);

module.exports = router;
