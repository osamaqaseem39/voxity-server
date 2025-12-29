const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Comment = require('../models/Comment');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { auth } = require('../middleware/auth');

// @route   GET /api/comments
// @desc    Get all comments
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { task, project } = req.query;
    const filter = {};

    if (task) filter.task = task;
    if (project) filter.project = project;

    const comments = await Comment.find(filter)
      .populate('user', 'name email')
      .populate('task', 'title')
      .populate('project', 'projectName')
      .sort({ createdAt: -1 });

    res.json(comments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/comments
// @desc    Create comment
// @access  Private
router.post('/', auth, [
  body('message').trim().notEmpty().withMessage('Message is required'),
  body('task').optional(),
  body('project').optional()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { task, project } = req.body;

    // Must have either task or project
    if (!task && !project) {
      return res.status(400).json({ message: 'Either task or project is required' });
    }

    // Verify task/project exists and user has access
    if (task) {
      const taskDoc = await Task.findById(task);
      if (!taskDoc) {
        return res.status(404).json({ message: 'Task not found' });
      }

      // Check if employee has access
      if (req.user.role === 'employee') {
        if (taskDoc.assignedTo?.toString() !== req.user._id.toString()) {
          return res.status(403).json({ message: 'Access denied' });
        }
      }
    }

    if (project) {
      const projectDoc = await Project.findById(project);
      if (!projectDoc) {
        return res.status(404).json({ message: 'Project not found' });
      }

      // Check if employee has access
      if (req.user.role === 'employee') {
        const isMember = projectDoc.teamMembers.some(
          member => member.toString() === req.user._id.toString()
        );
        const isManager = projectDoc.projectManager?.toString() === req.user._id.toString();
        
        if (!isMember && !isManager) {
          return res.status(403).json({ message: 'Access denied' });
        }
      }
    }

    const comment = new Comment({
      ...req.body,
      user: req.user._id
    });

    await comment.save();

    await comment.populate([
      { path: 'user', select: 'name email' },
      { path: 'task', select: 'title' },
      { path: 'project', select: 'projectName' }
    ]);

    res.status(201).json(comment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/comments/:id
// @desc    Delete comment
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Users can only delete their own comments (unless admin/manager)
    const isManager = req.user.role === 'admin' || req.user.role === 'manager';
    const isOwner = comment.user.toString() === req.user._id.toString();

    if (!isManager && !isOwner) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await Comment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Comment deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

