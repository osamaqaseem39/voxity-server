import express, { Request, Response, Router } from 'express';
import { body, validationResult } from 'express-validator';
import Task from '../models/Task';
import Project from '../models/Project';
import { auth, authorize } from '../middleware/auth';

const router: Router = express.Router();

interface CreateTaskBody {
  title: string;
  description?: string;
  project: string;
  assignedTo?: string;
  priority?: string;
  status?: string;
  dueDate?: string;
  estimatedHours?: number;
}

// @route   GET /api/tasks
// @desc    Get all tasks
// @access  Private
router.get('/', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { project, status, assignedTo } = req.query;
    const filter: any = {};

    // Employees can only see tasks assigned to them
    if (req.user!.role === 'employee') {
      filter.assignedTo = req.user!._id;
    }

    if (project) filter.project = project;
    if (status) filter.status = status;
    if (assignedTo && req.user!.role !== 'employee') filter.assignedTo = assignedTo;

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
router.get('/:id', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('project', 'projectName status client')
      .populate('assignedTo', 'name email designation');

    if (!task) {
      res.status(404).json({ message: 'Task not found' });
      return;
    }

    // Check if employee has access
    if (req.user!.role === 'employee') {
      const assignedToId = (task.assignedTo as any)?._id?.toString();
      if (assignedToId !== req.user!._id.toString()) {
        res.status(403).json({ message: 'Access denied' });
        return;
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
], async (req: Request<{}, {}, CreateTaskBody>, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    // Verify project exists
    const project = await Project.findById(req.body.project);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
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
], async (req: Request, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404).json({ message: 'Task not found' });
      return;
    }

    // Check permissions
    const isManager = req.user!.role === 'admin' || req.user!.role === 'manager';
    const isAssigned = task.assignedTo?.toString() === req.user!._id.toString();

    if (!isManager && !isAssigned) {
      res.status(403).json({ message: 'Access denied' });
      return;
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
router.delete('/:id', auth, authorize('admin', 'manager'), async (req: Request, res: Response): Promise<void> => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
      res.status(404).json({ message: 'Task not found' });
      return;
    }
    res.json({ message: 'Task deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

