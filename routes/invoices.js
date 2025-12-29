const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Invoice = require('../models/Invoice');
const Client = require('../models/Client');
const { auth, authorize } = require('../middleware/auth');

// Generate invoice number
const generateInvoiceNumber = async () => {
  const count = await Invoice.countDocuments();
  return `INV-${String(count + 1).padStart(6, '0')}`;
};

// @route   GET /api/invoices
// @desc    Get all invoices
// @access  Private (Admin, Manager)
router.get('/', auth, authorize('admin', 'manager'), async (req, res) => {
  try {
    const { client, status } = req.query;
    const filter = {};

    if (client) filter.client = client;
    if (status) filter.status = status;

    const invoices = await Invoice.find(filter)
      .populate('client', 'companyName contactPerson email')
      .populate('project', 'projectName')
      .sort({ issuedDate: -1 });

    res.json(invoices);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/invoices/:id
// @desc    Get invoice by ID
// @access  Private (Admin, Manager)
router.get('/:id', auth, authorize('admin', 'manager'), async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('client', 'companyName contactPerson email phone address')
      .populate('project', 'projectName');

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    res.json(invoice);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/invoices
// @desc    Create invoice
// @access  Private (Admin, Manager)
router.post('/', auth, authorize('admin', 'manager'), [
  body('client').notEmpty().withMessage('Client is required'),
  body('amount').isFloat({ min: 0 }).withMessage('Amount must be a positive number'),
  body('status').optional().isIn(['pending', 'paid', 'overdue'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Verify client exists
    const client = await Client.findById(req.body.client);
    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    const invoiceNumber = await generateInvoiceNumber();

    const invoice = new Invoice({
      ...req.body,
      invoiceNumber
    });

    await invoice.save();

    await invoice.populate([
      { path: 'client', select: 'companyName contactPerson email' },
      { path: 'project', select: 'projectName' }
    ]);

    res.status(201).json(invoice);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/invoices/:id
// @desc    Update invoice
// @access  Private (Admin, Manager)
router.put('/:id', auth, authorize('admin', 'manager'), [
  body('status').optional().isIn(['pending', 'paid', 'overdue'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const invoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate([
      { path: 'client', select: 'companyName contactPerson email' },
      { path: 'project', select: 'projectName' }
    ]);

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    res.json(invoice);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/invoices/:id
// @desc    Delete invoice
// @access  Private (Admin)
router.delete('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const invoice = await Invoice.findByIdAndDelete(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    res.json({ message: 'Invoice deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

