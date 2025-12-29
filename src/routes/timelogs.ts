import express, { Request, Response, Router } from 'express';
import { body, validationResult } from 'express-validator';
import TimeLog from '../models/TimeLog';
import Task from '../models/Task';
import { auth } from '../middleware/auth';

const router: Router = express.Router();

interface CreateTimeLogBody {
  task: string;
  hoursWorked: number;
  workDate?: string;
  description?: string;
}

// @route   GET /api/timelogs
// @desc    Get all time logs
// @access  Private
router.get('/', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { task, user, startDate, endDate } = req.query;
    const filter: any = {};

    // Employees can only see their own time logs
    if (req.user!.role === 'employee') {
      filter.user = req.user!._id;
    } else if (user) {
      filter.user = user;
    }

    if (task) filter.task = task;

    if (startDate || endDate) {
      filter.workDate = {};
      if (startDate) filter.workDate.$gte = new Date(startDate as string);
      if (endDate) filter.workDate.$lte = new Date(endDate as string);
    }

    const timeLogs = await TimeLog.find(filter)
      .populate('task', 'title project')
      .populate('user', 'name email')
      .sort({ workDate: -1 });

    res.json(timeLogs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/timelogs
// @desc    Create time log
// @access  Private
router.post('/', auth, [
  body('task').notEmpty().withMessage('Task is required'),
  body('hoursWorked').isFloat({ min: 0 }).withMessage('Hours worked must be a positive number'),
  body('workDate').optional().isISO8601().withMessage('Invalid date format')
], async (req: Request<{}, {}, CreateTimeLogBody>, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    // Verify task exists
    const task = await Task.findById(req.body.task);
    if (!task) {
      res.status(404).json({ message: 'Task not found' });
      return;
    }

    // Employees can only log time for tasks assigned to them
    if (req.user!.role === 'employee') {
      if (task.assignedTo?.toString() !== req.user!._id.toString()) {
        res.status(403).json({ message: 'You can only log time for tasks assigned to you' });
        return;
      }
    }

    const timeLog = new TimeLog({
      ...req.body,
      user: req.user!._id
    });

    await timeLog.save();

    // Update task actual hours
    task.actualHours = (task.actualHours || 0) + timeLog.hoursWorked;
    await task.save();

    await timeLog.populate([
      { path: 'task', select: 'title project' },
      { path: 'user', select: 'name email' }
    ]);

    res.status(201).json(timeLog);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/timelogs/:id
// @desc    Update time log
// @access  Private
router.put('/:id', auth, [
  body('hoursWorked').optional().isFloat({ min: 0 })
], async (req: Request, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const timeLog = await TimeLog.findById(req.params.id);
    if (!timeLog) {
      res.status(404).json({ message: 'Time log not found' });
      return;
    }

    // Check permissions
    const isManager = req.user!.role === 'admin' || req.user!.role === 'manager';
    const isOwner = timeLog.user.toString() === req.user!._id.toString();

    if (!isManager && !isOwner) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    const oldHours = timeLog.hoursWorked;
    Object.assign(timeLog, req.body);
    await timeLog.save();

    // Update task actual hours if hours changed
    if (req.body.hoursWorked !== undefined && req.body.hoursWorked !== oldHours) {
      const task = await Task.findById(timeLog.task);
      if (task) {
        task.actualHours = (task.actualHours || 0) - oldHours + timeLog.hoursWorked;
        await task.save();
      }
    }

    await timeLog.populate([
      { path: 'task', select: 'title project' },
      { path: 'user', select: 'name email' }
    ]);

    res.json(timeLog);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/timelogs/:id
// @desc    Delete time log
// @access  Private
router.delete('/:id', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const timeLog = await TimeLog.findById(req.params.id);
    if (!timeLog) {
      res.status(404).json({ message: 'Time log not found' });
      return;
    }

    // Check permissions
    const isManager = req.user!.role === 'admin' || req.user!.role === 'manager';
    const isOwner = timeLog.user.toString() === req.user!._id.toString();

    if (!isManager && !isOwner) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    // Update task actual hours
    const task = await Task.findById(timeLog.task);
    if (task) {
      task.actualHours = Math.max(0, (task.actualHours || 0) - timeLog.hoursWorked);
      await task.save();
    }

    await TimeLog.findByIdAndDelete(req.params.id);
    res.json({ message: 'Time log deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

