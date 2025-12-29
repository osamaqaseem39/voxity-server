"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const User_1 = __importDefault(require("../models/User"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// @route   GET /api/users
// @desc    Get all users
// @access  Private (Admin, Manager)
router.get('/', auth_1.auth, (0, auth_1.authorize)('admin', 'manager'), async (_req, res) => {
    try {
        const users = await User_1.default.find().select('-password').sort({ createdAt: -1 });
        res.json(users);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   GET /api/users/:id
// @desc    Get user by ID
// @access  Private
router.get('/:id', auth_1.auth, async (req, res) => {
    try {
        const user = await User_1.default.findById(req.params.id).select('-password');
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        res.json(user);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   PUT /api/users/:id
// @desc    Update user
// @access  Private (Admin, Manager, or self)
router.put('/:id', auth_1.auth, [
    (0, express_validator_1.body)('name').optional().trim().notEmpty(),
    (0, express_validator_1.body)('email').optional().isEmail(),
    (0, express_validator_1.body)('role').optional().isIn(['admin', 'manager', 'employee']),
    (0, express_validator_1.body)('phone').optional(),
    (0, express_validator_1.body)('designation').optional()
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }
        const user = await User_1.default.findById(req.params.id);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        // Check permissions
        if (req.user.role !== 'admin' && req.user.role !== 'manager' && req.user._id.toString() !== req.params.id) {
            res.status(403).json({ message: 'Access denied' });
            return;
        }
        // Only admin can change role
        if (req.body.role && req.user.role !== 'admin') {
            delete req.body.role;
        }
        Object.assign(user, req.body);
        await user.save();
        res.json(user);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   DELETE /api/users/:id
// @desc    Deactivate user (soft delete)
// @access  Private (Admin, Manager)
router.delete('/:id', auth_1.auth, (0, auth_1.authorize)('admin', 'manager'), async (req, res) => {
    try {
        const user = await User_1.default.findById(req.params.id);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        user.isActive = false;
        await user.save();
        res.json({ message: 'User deactivated' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;
//# sourceMappingURL=users.js.map