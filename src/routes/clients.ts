import express, { Request, Response, Router } from 'express';
import { body, validationResult } from 'express-validator';
import Client from '../models/Client';
import { auth, authorize } from '../middleware/auth';

const router: Router = express.Router();

interface CreateClientBody {
  companyName: string;
  contactPerson: string;
  email: string;
  phone?: string;
  address?: string;
  industry?: string;
  status?: string;
}

// @route   GET /api/clients
// @desc    Get all clients
// @access  Private
router.get('/', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.query;
    const filter: any = {};
    if (status) filter.status = status;

    const clients = await Client.find(filter)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
    res.json(clients);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/clients/:id
// @desc    Get client by ID
// @access  Private
router.get('/:id', auth, async (req: Request, res: Response): Promise<void> => {
  try {
    const client = await Client.findById(req.params.id)
      .populate('createdBy', 'name email');
    if (!client) {
      res.status(404).json({ message: 'Client not found' });
      return;
    }
    res.json(client);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/clients
// @desc    Create new client
// @access  Private (Admin, Manager)
router.post('/', auth, authorize('admin', 'manager'), [
  body('companyName').trim().notEmpty().withMessage('Company name is required'),
  body('contactPerson').trim().notEmpty().withMessage('Contact person is required'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('status').optional().isIn(['active', 'inactive', 'prospect'])
], async (req: Request<{}, {}, CreateClientBody>, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const client = new Client({
      ...req.body,
      createdBy: req.user!._id
    });

    await client.save();
    await client.populate('createdBy', 'name email');

    res.status(201).json(client);
  } catch (error: any) {
    console.error(error);
    if (error.code === 11000) {
      res.status(400).json({ message: 'Client with this email already exists' });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/clients/:id
// @desc    Update client
// @access  Private (Admin, Manager)
router.put('/:id', auth, authorize('admin', 'manager'), [
  body('status').optional().isIn(['active', 'inactive', 'prospect'])
], async (req: Request, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const client = await Client.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    if (!client) {
      res.status(404).json({ message: 'Client not found' });
      return;
    }

    res.json(client);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/clients/:id
// @desc    Delete client
// @access  Private (Admin)
router.delete('/:id', auth, authorize('admin'), async (req: Request, res: Response): Promise<void> => {
  try {
    const client = await Client.findByIdAndDelete(req.params.id);
    if (!client) {
      res.status(404).json({ message: 'Client not found' });
      return;
    }
    res.json({ message: 'Client deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

