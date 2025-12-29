const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const File = require('../models/File');
const { auth } = require('../middleware/auth');

// @route   GET /api/files
// @desc    Get all files
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { project, task } = req.query;
    const filter = {};

    if (project) filter.project = project;
    if (task) filter.task = task;

    const files = await File.find(filter)
      .populate('project', 'projectName')
      .populate('task', 'title')
      .populate('uploadedBy', 'name email')
      .sort({ uploadedAt: -1 });

    res.json(files);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/files
// @desc    Create file record (actual file upload should be handled separately with multer)
// @access  Private
router.post('/', auth, [
  body('fileName').trim().notEmpty().withMessage('File name is required'),
  body('fileUrl').trim().notEmpty().withMessage('File URL is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const file = new File({
      ...req.body,
      uploadedBy: req.user._id
    });

    await file.save();

    await file.populate([
      { path: 'project', select: 'projectName' },
      { path: 'task', select: 'title' },
      { path: 'uploadedBy', select: 'name email' }
    ]);

    res.status(201).json(file);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/files/:id
// @desc    Delete file
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    // Users can only delete their own files (unless admin/manager)
    const isManager = req.user.role === 'admin' || req.user.role === 'manager';
    const isOwner = file.uploadedBy.toString() === req.user._id.toString();

    if (!isManager && !isOwner) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await File.findByIdAndDelete(req.params.id);
    res.json({ message: 'File deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

