"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const Comment_1 = __importDefault(require("../models/Comment"));
const Task_1 = __importDefault(require("../models/Task"));
const Project_1 = __importDefault(require("../models/Project"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// @route   GET /api/comments
// @desc    Get all comments
// @access  Private
router.get('/', auth_1.auth, async (req, res) => {
    try {
        const { task, project } = req.query;
        const filter = {};
        if (task)
            filter.task = task;
        if (project)
            filter.project = project;
        const comments = await Comment_1.default.find(filter)
            .populate('user', 'name email')
            .populate('task', 'title')
            .populate('project', 'projectName')
            .sort({ createdAt: -1 });
        res.json(comments);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/comments
// @desc    Create comment
// @access  Private
router.post('/', auth_1.auth, [
    (0, express_validator_1.body)('message').trim().notEmpty().withMessage('Message is required'),
    (0, express_validator_1.body)('task').optional(),
    (0, express_validator_1.body)('project').optional()
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }
        const { task, project } = req.body;
        // Must have either task or project
        if (!task && !project) {
            res.status(400).json({ message: 'Either task or project is required' });
            return;
        }
        // Verify task/project exists and user has access
        if (task) {
            const taskDoc = await Task_1.default.findById(task);
            if (!taskDoc) {
                res.status(404).json({ message: 'Task not found' });
                return;
            }
            // Check if employee has access
            if (req.user.role === 'employee') {
                if (taskDoc.assignedTo?.toString() !== req.user._id.toString()) {
                    res.status(403).json({ message: 'Access denied' });
                    return;
                }
            }
        }
        if (project) {
            const projectDoc = await Project_1.default.findById(project);
            if (!projectDoc) {
                res.status(404).json({ message: 'Project not found' });
                return;
            }
            // Check if employee has access
            if (req.user.role === 'employee') {
                const isMember = projectDoc.teamMembers.some((member) => member.toString() === req.user._id.toString());
                const isManager = projectDoc.projectManager?.toString() === req.user._id.toString();
                if (!isMember && !isManager) {
                    res.status(403).json({ message: 'Access denied' });
                    return;
                }
            }
        }
        const comment = new Comment_1.default({
            ...req.body,
            user: req.user._id
        });
        await comment.save();
        await comment.populate([
            { path: 'user', select: 'name email' },
            { path: 'task', select: 'title' },
            { path: 'project', select: 'projectName' }
        ]);
        res.status(201).json(comment);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   DELETE /api/comments/:id
// @desc    Delete comment
// @access  Private
router.delete('/:id', auth_1.auth, async (req, res) => {
    try {
        const comment = await Comment_1.default.findById(req.params.id);
        if (!comment) {
            res.status(404).json({ message: 'Comment not found' });
            return;
        }
        const authReq = req;
        // Users can only delete their own comments (unless admin/manager)
        const isManager = authReq.user.role === 'admin' || authReq.user.role === 'manager';
        const isOwner = comment.user.toString() === authReq.user._id.toString();
        if (!isManager && !isOwner) {
            res.status(403).json({ message: 'Access denied' });
            return;
        }
        await Comment_1.default.findByIdAndDelete(req.params.id);
        res.json({ message: 'Comment deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;
//# sourceMappingURL=comments.js.map