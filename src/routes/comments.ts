import express, { Request, Response, Router } from 'express';
import { body, validationResult } from 'express-validator';
import Comment from '../models/Comment';
import Task from '../models/Task';
import Project from '../models/Project';
import { auth } from '../middleware/auth';
import { AuthRequest } from '../types';

const router: Router = express.Router();

interface CreateCommentBody {
  message: string;
  task?: string;
  project?: string;
}

// @route   GET /api/comments
// @desc    Get all comments
// @access  Private
router.get('/', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { task, project } = req.query;
    const filter: any = {};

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
], async (req: Request<{}, {}, CreateCommentBody>, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { task, project } = req.body;

    // Must have either task or project
    if (!task && !project) {
      res.status(400).json({ message: 'Either task or project is required' });
      return;
    }

    // Verify task/project exists and user has access
    if (task) {
      const taskDoc = await Task.findById(task);
      if (!taskDoc) {
        res.status(404).json({ message: 'Task not found' });
        return;
      }

      // Check if employee has access
      if (req.user!.role === 'employee') {
        if (taskDoc.assignedTo?.toString() !== req.user!._id.toString()) {
          res.status(403).json({ message: 'Access denied' });
          return;
        }
      }
    }

    if (project) {
      const projectDoc = await Project.findById(project);
      if (!projectDoc) {
        res.status(404).json({ message: 'Project not found' });
        return;
      }

      // Check if employee has access
      if (req.user!.role === 'employee') {
        const isMember = projectDoc.teamMembers.some(
          (member: any) => member.toString() === req.user!._id.toString()
        );
        const isManager = projectDoc.projectManager?.toString() === req.user!._id.toString();
        
        if (!isMember && !isManager) {
          res.status(403).json({ message: 'Access denied' });
          return;
        }
      }
    }

    const comment = new Comment({
      ...req.body,
      user: req.user!._id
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
router.delete('/:id', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      res.status(404).json({ message: 'Comment not found' });
      return;
    }

    const authReq = req as AuthRequest;

    // Users can only delete their own comments (unless admin/manager)
    const isManager = authReq.user!.role === 'admin' || authReq.user!.role === 'manager';
    const isOwner = comment.user.toString() === authReq.user!._id.toString();

    if (!isManager && !isOwner) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    await Comment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Comment deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

