import express, { Request, Response, Router } from 'express';
import { body, validationResult } from 'express-validator';
import Project from '../models/Project';
import Client from '../models/Client';
import { auth, authorize } from '../middleware/auth';

const router: Router = express.Router();

interface CreateProjectBody {
  projectName: string;
  description?: string;
  client: string;
  projectManager?: string;
  teamMembers?: string[];
  status?: string;
  startDate?: string;
  endDate?: string;
  budget?: number;
}

// @route   GET /api/projects
// @desc    Get all projects
// @access  Private
router.get('/', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, client } = req.query;
    const filter: any = {};

    // Employees can only see projects they're assigned to
    if (req.user!.role === 'employee') {
      filter.$or = [
        { teamMembers: req.user!._id },
        { projectManager: req.user!._id }
      ];
    }

    if (status) filter.status = status;
    if (client) filter.client = client;

    const projects = await Project.find(filter)
      .populate('client', 'companyName contactPerson email')
      .populate('projectManager', 'name email designation')
      .populate('teamMembers', 'name email designation')
      .sort({ createdAt: -1 });

    res.json(projects);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/projects/:id
// @desc    Get project by ID
// @access  Private
router.get('/:id', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('client', 'companyName contactPerson email phone')
      .populate('projectManager', 'name email designation')
      .populate('teamMembers', 'name email designation');

    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    // Check if employee has access
    if (req.user!.role === 'employee') {
      const isMember = project.teamMembers.some(
        (member: any) => member._id.toString() === req.user!._id.toString()
      );
      const isManager = project.projectManager && (project.projectManager as any)._id.toString() === req.user!._id.toString();
      
      if (!isMember && !isManager) {
        res.status(403).json({ message: 'Access denied' });
        return;
      }
    }

    res.json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/projects
// @desc    Create new project
// @access  Private (Admin, Manager)
router.post('/', auth, authorize('admin', 'manager'), [
  body('projectName').trim().notEmpty().withMessage('Project name is required'),
  body('client').notEmpty().withMessage('Client is required'),
  body('status').optional().isIn(['planning', 'in-progress', 'completed', 'on-hold'])
], async (req: Request<{}, {}, CreateProjectBody>, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    // Verify client exists
    const client = await Client.findById(req.body.client);
    if (!client) {
      res.status(404).json({ message: 'Client not found' });
      return;
    }

    const project = new Project(req.body);
    await project.save();

    await project.populate([
      { path: 'client', select: 'companyName contactPerson email' },
      { path: 'projectManager', select: 'name email designation' },
      { path: 'teamMembers', select: 'name email designation' }
    ]);

    res.status(201).json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/projects/:id
// @desc    Update project
// @access  Private (Admin, Manager, or Project Manager)
router.put('/:id', auth, [
  body('status').optional().isIn(['planning', 'in-progress', 'completed', 'on-hold'])
], async (req: Request, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    // Check permissions
    const isManager = req.user!.role === 'admin' || req.user!.role === 'manager';
    const isProjectManager = project.projectManager?.toString() === req.user!._id.toString();

    if (!isManager && !isProjectManager) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    Object.assign(project, req.body);
    await project.save();

    await project.populate([
      { path: 'client', select: 'companyName contactPerson email' },
      { path: 'projectManager', select: 'name email designation' },
      { path: 'teamMembers', select: 'name email designation' }
    ]);

    res.json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/projects/:id
// @desc    Delete project
// @access  Private (Admin)
router.delete('/:id', auth, authorize('admin'), async (req: Request, res: Response): Promise<void> => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }
    res.json({ message: 'Project deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

