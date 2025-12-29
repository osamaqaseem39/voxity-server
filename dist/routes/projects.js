"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const Project_1 = __importDefault(require("../models/Project"));
const Client_1 = __importDefault(require("../models/Client"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// @route   GET /api/projects
// @desc    Get all projects
// @access  Private
router.get('/', auth_1.auth, async (req, res) => {
    try {
        const { status, client } = req.query;
        const filter = {};
        // Employees can only see projects they're assigned to
        if (req.user.role === 'employee') {
            filter.$or = [
                { teamMembers: req.user._id },
                { projectManager: req.user._id }
            ];
        }
        if (status)
            filter.status = status;
        if (client)
            filter.client = client;
        const projects = await Project_1.default.find(filter)
            .populate('client', 'companyName contactPerson email')
            .populate('projectManager', 'name email designation')
            .populate('teamMembers', 'name email designation')
            .sort({ createdAt: -1 });
        res.json(projects);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   GET /api/projects/:id
// @desc    Get project by ID
// @access  Private
router.get('/:id', auth_1.auth, async (req, res) => {
    try {
        const project = await Project_1.default.findById(req.params.id)
            .populate('client', 'companyName contactPerson email phone')
            .populate('projectManager', 'name email designation')
            .populate('teamMembers', 'name email designation');
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        // Check if employee has access
        if (req.user.role === 'employee') {
            const isMember = project.teamMembers.some((member) => member._id.toString() === req.user._id.toString());
            const isManager = project.projectManager && project.projectManager._id.toString() === req.user._id.toString();
            if (!isMember && !isManager) {
                res.status(403).json({ message: 'Access denied' });
                return;
            }
        }
        res.json(project);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/projects
// @desc    Create new project
// @access  Private (Admin, Manager)
router.post('/', auth_1.auth, (0, auth_1.authorize)('admin', 'manager'), [
    (0, express_validator_1.body)('projectName').trim().notEmpty().withMessage('Project name is required'),
    (0, express_validator_1.body)('client').notEmpty().withMessage('Client is required'),
    (0, express_validator_1.body)('status').optional().isIn(['planning', 'in-progress', 'completed', 'on-hold'])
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
        const project = new Project_1.default(req.body);
        await project.save();
        await project.populate([
            { path: 'client', select: 'companyName contactPerson email' },
            { path: 'projectManager', select: 'name email designation' },
            { path: 'teamMembers', select: 'name email designation' }
        ]);
        res.status(201).json(project);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   PUT /api/projects/:id
// @desc    Update project
// @access  Private (Admin, Manager, or Project Manager)
router.put('/:id', auth_1.auth, [
    (0, express_validator_1.body)('status').optional().isIn(['planning', 'in-progress', 'completed', 'on-hold'])
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }
        const project = await Project_1.default.findById(req.params.id);
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        // Check permissions
        const isManager = req.user.role === 'admin' || req.user.role === 'manager';
        const isProjectManager = project.projectManager?.toString() === req.user._id.toString();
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
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   DELETE /api/projects/:id
// @desc    Delete project
// @access  Private (Admin)
router.delete('/:id', auth_1.auth, (0, auth_1.authorize)('admin'), async (req, res) => {
    try {
        const project = await Project_1.default.findByIdAndDelete(req.params.id);
        if (!project) {
            res.status(404).json({ message: 'Project not found' });
            return;
        }
        res.json({ message: 'Project deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;
//# sourceMappingURL=projects.js.map