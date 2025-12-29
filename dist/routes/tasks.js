"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const Task_1 = __importDefault(require("../models/Task"));
const Project_1 = __importDefault(require("../models/Project"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// @route   GET /api/tasks
// @desc    Get all tasks
// @access  Private
router.get('/', auth_1.auth, async (req, res) => {
    try {
        const { project, status, assignedTo } = req.query;
        const filter = {};
        // Employees can only see tasks assigned to them
        if (req.user.role === 'employee') {
            filter.assignedTo = req.user._id;
        }
        if (project)
            filter.project = project;
        if (status)
            filter.status = status;
        if (assignedTo && req.user.role !== 'employee')
            filter.assignedTo = assignedTo;
        const tasks = await Task_1.default.find(filter)
            .populate('project', 'projectName status')
            .populate('assignedTo', 'name email designation')
            .sort({ createdAt: -1 });
        res.json(tasks);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   GET /api/tasks/:id
// @desc    Get task by ID
// @access  Private
router.get('/:id', auth_1.auth, async (req, res) => {
    try {
        const task = await Task_1.default.findById(req.params.id)
            .populate('project', 'projectName status client')
            .populate('assignedTo', 'name email designation');
        if (!task) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }
        // Check if employee has access
        if (req.user.role === 'employee') {
            const assignedToId = task.assignedTo?._id?.toString();
            if (assignedToId !== req.user._id.toString()) {
                res.status(403).json({ message: 'Access denied' });
                return;
            }
        }
        res.json(task);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/tasks
// @desc    Create new task
// @access  Private (Admin, Manager)
router.post('/', auth_1.auth, (0, auth_1.authorize)('admin', 'manager'), [
    (0, express_validator_1.body)('title').trim().notEmpty().withMessage('Title is required'),
    (0, express_validator_1.body)('project').notEmpty().withMessage('Project is required'),
    (0, express_validator_1.body)('priority').optional().isIn(['low', 'medium', 'high']),
    (0, express_validator_1.body)('status').optional().isIn(['todo', 'in-progress', 'review', 'done'])
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }
        // Verify project exists
        const project = await Project_1.default.findById(req.body.project);
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        const task = new Task_1.default(req.body);
        await task.save();
        await task.populate([
            { path: 'project', select: 'projectName status' },
            { path: 'assignedTo', select: 'name email designation' }
        ]);
        res.status(201).json(task);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   PUT /api/tasks/:id
// @desc    Update task
// @access  Private
router.put('/:id', auth_1.auth, [
    (0, express_validator_1.body)('priority').optional().isIn(['low', 'medium', 'high']),
    (0, express_validator_1.body)('status').optional().isIn(['todo', 'in-progress', 'review', 'done'])
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }
        const task = await Task_1.default.findById(req.params.id);
        if (!task) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }
        // Check permissions
        const isManager = req.user.role === 'admin' || req.user.role === 'manager';
        const isAssigned = task.assignedTo?.toString() === req.user._id.toString();
        if (!isManager && !isAssigned) {
            res.status(403).json({ message: 'Access denied' });
            return;
        }
        Object.assign(task, req.body);
        await task.save();
        await task.populate([
            { path: 'project', select: 'projectName status' },
            { path: 'assignedTo', select: 'name email designation' }
        ]);
        res.json(task);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   DELETE /api/tasks/:id
// @desc    Delete task
// @access  Private (Admin, Manager)
router.delete('/:id', auth_1.auth, (0, auth_1.authorize)('admin', 'manager'), async (req, res) => {
    try {
        const task = await Task_1.default.findByIdAndDelete(req.params.id);
        if (!task) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }
        res.json({ message: 'Task deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;
//# sourceMappingURL=tasks.js.map