import express, { Request, Response, Router } from 'express';
import { body, validationResult } from 'express-validator';
import File from '../models/File';
import { auth } from '../middleware/auth';
import { AuthRequest } from '../types';

const router: Router = express.Router();

interface CreateFileBody {
  fileName: string;
  fileUrl: string;
  project?: string;
  task?: string;
}

// @route   GET /api/files
// @desc    Get all files
// @access  Private
router.get('/', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { project, task } = req.query;
    const filter: any = {};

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
], async (req: Request<{}, {}, CreateFileBody>, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const authReq = req as AuthRequest;
    const file = new File({
      ...req.body,
      uploadedBy: authReq.user!._id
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
router.delete('/:id', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) {
      res.status(404).json({ message: 'File not found' });
      return;
    }

    const authReq = req as AuthRequest;

    // Users can only delete their own files (unless admin/manager)
    const isManager = authReq.user!.role === 'admin' || authReq.user!.role === 'manager';
    const isOwner = file.uploadedBy.toString() === authReq.user!._id.toString();

    if (!isManager && !isOwner) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    await File.findByIdAndDelete(req.params.id);
    res.json({ message: 'File deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

