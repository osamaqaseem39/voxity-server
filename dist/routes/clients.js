"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const Client_1 = __importDefault(require("../models/Client"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// @route   GET /api/clients
// @desc    Get all clients
// @access  Private
router.get('/', auth_1.auth, async (req, res) => {
    try {
        const { status } = req.query;
        const filter = {};
        if (status)
            filter.status = status;
        const clients = await Client_1.default.find(filter)
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 });
        res.json(clients);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   GET /api/clients/:id
// @desc    Get client by ID
// @access  Private
router.get('/:id', auth_1.auth, async (req, res) => {
    try {
        const client = await Client_1.default.findById(req.params.id)
            .populate('createdBy', 'name email');
        if (!client) {
            res.status(404).json({ message: 'Client not found' });
            return;
        }
        res.json(client);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/clients
// @desc    Create new client
// @access  Private (Admin, Manager)
router.post('/', auth_1.auth, (0, auth_1.authorize)('admin', 'manager'), [
    (0, express_validator_1.body)('companyName').trim().notEmpty().withMessage('Company name is required'),
    (0, express_validator_1.body)('contactPerson').trim().notEmpty().withMessage('Contact person is required'),
    (0, express_validator_1.body)('email').isEmail().withMessage('Please provide a valid email'),
    (0, express_validator_1.body)('status').optional().isIn(['active', 'inactive', 'prospect'])
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }
        const client = new Client_1.default({
            ...req.body,
            createdBy: req.user._id
        });
        await client.save();
        await client.populate('createdBy', 'name email');
        res.status(201).json(client);
    }
    catch (error) {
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
router.put('/:id', auth_1.auth, (0, auth_1.authorize)('admin', 'manager'), [
    (0, express_validator_1.body)('status').optional().isIn(['active', 'inactive', 'prospect'])
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }
        const client = await Client_1.default.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate('createdBy', 'name email');
        if (!client) {
            res.status(404).json({ message: 'Client not found' });
            return;
        }
        res.json(client);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   DELETE /api/clients/:id
// @desc    Delete client
// @access  Private (Admin)
router.delete('/:id', auth_1.auth, (0, auth_1.authorize)('admin'), async (req, res) => {
    try {
        const client = await Client_1.default.findByIdAndDelete(req.params.id);
        if (!client) {
            res.status(404).json({ message: 'Client not found' });
            return;
        }
        res.json({ message: 'Client deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;
//# sourceMappingURL=clients.js.map