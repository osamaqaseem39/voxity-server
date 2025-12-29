"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const Invoice_1 = __importDefault(require("../models/Invoice"));
const Client_1 = __importDefault(require("../models/Client"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// Generate invoice number
const generateInvoiceNumber = async () => {
    const count = await Invoice_1.default.countDocuments();
    return `INV-${String(count + 1).padStart(6, '0')}`;
};
// @route   GET /api/invoices
// @desc    Get all invoices
// @access  Private (Admin, Manager)
router.get('/', auth_1.auth, (0, auth_1.authorize)('admin', 'manager'), async (req, res) => {
    try {
        const { client, status } = req.query;
        const filter = {};
        if (client)
            filter.client = client;
        if (status)
            filter.status = status;
        const invoices = await Invoice_1.default.find(filter)
            .populate('client', 'companyName contactPerson email')
            .populate('project', 'projectName')
            .sort({ issuedDate: -1 });
        res.json(invoices);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   GET /api/invoices/:id
// @desc    Get invoice by ID
// @access  Private (Admin, Manager)
router.get('/:id', auth_1.auth, (0, auth_1.authorize)('admin', 'manager'), async (req, res) => {
    try {
        const invoice = await Invoice_1.default.findById(req.params.id)
            .populate('client', 'companyName contactPerson email phone address')
            .populate('project', 'projectName');
        if (!invoice) {
            res.status(404).json({ message: 'Invoice not found' });
            return;
        }
        res.json(invoice);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/invoices
// @desc    Create invoice
// @access  Private (Admin, Manager)
router.post('/', auth_1.auth, (0, auth_1.authorize)('admin', 'manager'), [
    (0, express_validator_1.body)('client').notEmpty().withMessage('Client is required'),
    (0, express_validator_1.body)('amount').isFloat({ min: 0 }).withMessage('Amount must be a positive number'),
    (0, express_validator_1.body)('status').optional().isIn(['pending', 'paid', 'overdue'])
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }
        // Verify client exists
        const client = await Client_1.default.findById(req.body.client);
        if (!client) {
            res.status(404).json({ message: 'Client not found' });
            return;
        }
        const invoiceNumber = await generateInvoiceNumber();
        const invoice = new Invoice_1.default({
            ...req.body,
            invoiceNumber
        });
        await invoice.save();
        await invoice.populate([
            { path: 'client', select: 'companyName contactPerson email' },
            { path: 'project', select: 'projectName' }
        ]);
        res.status(201).json(invoice);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   PUT /api/invoices/:id
// @desc    Update invoice
// @access  Private (Admin, Manager)
router.put('/:id', auth_1.auth, (0, auth_1.authorize)('admin', 'manager'), [
    (0, express_validator_1.body)('status').optional().isIn(['pending', 'paid', 'overdue'])
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }
        const invoice = await Invoice_1.default.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate([
            { path: 'client', select: 'companyName contactPerson email' },
            { path: 'project', select: 'projectName' }
        ]);
        if (!invoice) {
            res.status(404).json({ message: 'Invoice not found' });
            return;
        }
        res.json(invoice);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   DELETE /api/invoices/:id
// @desc    Delete invoice
// @access  Private (Admin)
router.delete('/:id', auth_1.auth, (0, auth_1.authorize)('admin'), async (req, res) => {
    try {
        const invoice = await Invoice_1.default.findByIdAndDelete(req.params.id);
        if (!invoice) {
            res.status(404).json({ message: 'Invoice not found' });
            return;
        }
        res.json({ message: 'Invoice deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;
//# sourceMappingURL=invoices.js.map