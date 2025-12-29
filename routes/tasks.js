const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { auth, authorize } = require('../middleware/auth');

// @route   GET /api/tasks
// @desc    Get all tasks
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { project, status, assignedTo } = req.query;
    const filter = {};

    // Employees can only see tasks assigned to them
    if (req.user.role === 'employee') {
      filter.assignedTo = req.user._id;
    }

    if (project) filter.project = project;
    if (status) filter.status = status;
    if (assignedTo && req.user.role !== 'employee') filter.assignedTo = assignedTo;

    const tasks = await Task.find(filter)
      .populate('project', 'projectName status')
      .populate('assignedTo', 'name email designation')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/tasks/:id
// @desc    Get task by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('project', 'projectName status client')
      .populate('assignedTo', 'name email designation');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check if employee has access
    if (req.user.role === 'employee') {
      if (task.assignedTo?._id.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    res.json(task);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/tasks
// @desc    Create new task
// @access  Private (Admin, Manager)
router.post('/', auth, authorize('admin', 'manager'), [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('project').notEmpty().withMessage('Project is required'),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('status').optional().isIn(['todo', 'in-progress', 'review', 'done'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Verify project exists
    const project = await Project.findById(req.body.project);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const task = new Task(req.body);
    await task.save();

    await task.populate([
      { path: 'project', select: 'projectName status' },
      { path: 'assignedTo', select: 'name email designation' }
    ]);

    res.status(201).json(task);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/tasks/:id
// @desc    Update task
// @access  Private
router.put('/:id', auth, [
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('status').optional().isIn(['todo', 'in-progress', 'review', 'done'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check permissions
    const isManager = req.user.role === 'admin' || req.user.role === 'manager';
    const isAssigned = task.assignedTo?.toString() === req.user._id.toString();

    if (!isManager && !isAssigned) {
      return res.status(403).json({ message: 'Access denied' });
    }

    Object.assign(task, req.body);
    await task.save();

    await task.populate([
      { path: 'project', select: 'projectName status' },
      { path: 'assignedTo', select: 'name email designation' }
    ]);

    res.json(task);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/tasks/:id
// @desc    Delete task
// @access  Private (Admin, Manager)
router.delete('/:id', auth, authorize('admin', 'manager'), async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    res.json({ message: 'Task deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

