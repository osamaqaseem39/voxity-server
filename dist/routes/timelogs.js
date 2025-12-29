"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const TimeLog_1 = __importDefault(require("../models/TimeLog"));
const Task_1 = __importDefault(require("../models/Task"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// @route   GET /api/timelogs
// @desc    Get all time logs
// @access  Private
router.get('/', auth_1.auth, async (req, res) => {
    try {
        const { task, user, startDate, endDate } = req.query;
        const filter = {};
        // Employees can only see their own time logs
        if (req.user.role === 'employee') {
            filter.user = req.user._id;
        }
        else if (user) {
            filter.user = user;
        }
        if (task)
            filter.task = task;
        if (startDate || endDate) {
            filter.workDate = {};
            if (startDate)
                filter.workDate.$gte = new Date(startDate);
            if (endDate)
                filter.workDate.$lte = new Date(endDate);
        }
        const timeLogs = await TimeLog_1.default.find(filter)
            .populate('task', 'title project')
            .populate('user', 'name email')
            .sort({ workDate: -1 });
        res.json(timeLogs);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/timelogs
// @desc    Create time log
// @access  Private
router.post('/', auth_1.auth, [
    (0, express_validator_1.body)('task').notEmpty().withMessage('Task is required'),
    (0, express_validator_1.body)('hoursWorked').isFloat({ min: 0 }).withMessage('Hours worked must be a positive number'),
    (0, express_validator_1.body)('workDate').optional().isISO8601().withMessage('Invalid date format')
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }
        // Verify task exists
        const task = await Task_1.default.findById(req.body.task);
        if (!task) {
            res.status(404).json({ message: 'Task not found' });
            return;
        }
        // Employees can only log time for tasks assigned to them
        if (req.user.role === 'employee') {
            if (task.assignedTo?.toString() !== req.user._id.toString()) {
                res.status(403).json({ message: 'You can only log time for tasks assigned to you' });
                return;
            }
        }
        const timeLog = new TimeLog_1.default({
            ...req.body,
            user: req.user._id
        });
        await timeLog.save();
        // Update task actual hours
        task.actualHours = (task.actualHours || 0) + timeLog.hoursWorked;
        await task.save();
        await timeLog.populate([
            { path: 'task', select: 'title project' },
            { path: 'user', select: 'name email' }
        ]);
        res.status(201).json(timeLog);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   PUT /api/timelogs/:id
// @desc    Update time log
// @access  Private
router.put('/:id', auth_1.auth, [
    (0, express_validator_1.body)('hoursWorked').optional().isFloat({ min: 0 })
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }
        const timeLog = await TimeLog_1.default.findById(req.params.id);
        if (!timeLog) {
            res.status(404).json({ message: 'Time log not found' });
            return;
        }
        // Check permissions
        const isManager = req.user.role === 'admin' || req.user.role === 'manager';
        const isOwner = timeLog.user.toString() === req.user._id.toString();
        if (!isManager && !isOwner) {
            res.status(403).json({ message: 'Access denied' });
            return;
        }
        const oldHours = timeLog.hoursWorked;
        Object.assign(timeLog, req.body);
        await timeLog.save();
        // Update task actual hours if hours changed
        if (req.body.hoursWorked !== undefined && req.body.hoursWorked !== oldHours) {
            const task = await Task_1.default.findById(timeLog.task);
            if (task) {
                task.actualHours = (task.actualHours || 0) - oldHours + timeLog.hoursWorked;
                await task.save();
            }
        }
        await timeLog.populate([
            { path: 'task', select: 'title project' },
            { path: 'user', select: 'name email' }
        ]);
        res.json(timeLog);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   DELETE /api/timelogs/:id
// @desc    Delete time log
// @access  Private
router.delete('/:id', auth_1.auth, async (req, res) => {
    try {
        const timeLog = await TimeLog_1.default.findById(req.params.id);
        if (!timeLog) {
            res.status(404).json({ message: 'Time log not found' });
            return;
        }
        // Check permissions
        const isManager = req.user.role === 'admin' || req.user.role === 'manager';
        const isOwner = timeLog.user.toString() === req.user._id.toString();
        if (!isManager && !isOwner) {
            res.status(403).json({ message: 'Access denied' });
            return;
        }
        // Update task actual hours
        const task = await Task_1.default.findById(timeLog.task);
        if (task) {
            task.actualHours = Math.max(0, (task.actualHours || 0) - timeLog.hoursWorked);
            await task.save();
        }
        await TimeLog_1.default.findByIdAndDelete(req.params.id);
        res.json({ message: 'Time log deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;
//# sourceMappingURL=timelogs.js.map