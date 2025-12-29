import express, { Request, Response, Router } from 'express';
import { body, validationResult } from 'express-validator';
import User from '../models/User';
import { auth, authorize } from '../middleware/auth';

const router: Router = express.Router();

interface UpdateUserBody {
  name?: string;
  email?: string;
  role?: string;
  phone?: string;
  designation?: string;
}

// @route   GET /api/users
// @desc    Get all users
// @access  Private (Admin, Manager)
router.get('/', auth, authorize('admin', 'manager'), async (_req: Request, res: Response): Promise<void> => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/users/:id
// @desc    Get user by ID
// @access  Private
router.get('/:id', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/users/:id
// @desc    Update user
// @access  Private (Admin, Manager, or self)
router.put('/:id', auth, [
  body('name').optional().trim().notEmpty(),
  body('email').optional().isEmail(),
  body('role').optional().isIn(['admin', 'manager', 'employee']),
  body('phone').optional(),
  body('designation').optional()
], async (req: Request<{ id: string }, {}, UpdateUserBody>, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Check permissions
    if (req.user!.role !== 'admin' && req.user!.role !== 'manager' && req.user!._id.toString() !== req.params.id) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    // Only admin can change role
    if (req.body.role && req.user!.role !== 'admin') {
      delete req.body.role;
    }

    Object.assign(user, req.body);
    await user.save();

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/users/:id
// @desc    Deactivate user (soft delete)
// @access  Private (Admin, Manager)
router.delete('/:id', auth, authorize('admin', 'manager'), async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    user.isActive = false;
    await user.save();

    res.json({ message: 'User deactivated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

