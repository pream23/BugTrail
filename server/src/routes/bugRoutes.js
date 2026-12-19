const express = require('express');
const {
  listBugs,
  getBug,
  createBug,
  updateBug,
  updateBugStatus,
  assignBug,
  deleteBug,
} = require('../controllers/bugController');
const {
  listComments,
  addComment,
  deleteComment,
} = require('../controllers/commentController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createBugValidator,
  updateBugValidator,
  assignBugValidator,
  statusValidator,
  bugIdValidator,
  commentValidator,
  deleteCommentValidator,
} = require('../validators/bugValidators');

const router = express.Router();

router.use(protect);

router.get('/', listBugs);
router.post('/', createBugValidator, validate, createBug);
router.get('/:id', bugIdValidator, validate, getBug);
router.put('/:id', updateBugValidator, validate, updateBug);
router.patch('/:id/status', statusValidator, validate, updateBugStatus);
router.patch('/:id/assign', assignBugValidator, validate, assignBug);
router.delete('/:id', bugIdValidator, validate, deleteBug);

// Comments nested under bug
router.get('/:id/comments', bugIdValidator, validate, listComments);
router.post('/:id/comments', commentValidator, validate, addComment);
router.delete('/:id/comments/:commentId', deleteCommentValidator, validate, deleteComment);

module.exports = router;
