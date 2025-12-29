"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const File_1 = __importDefault(require("../models/File"));
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// @route   GET /api/files
// @desc    Get all files
// @access  Private
router.get('/', auth_1.auth, async (req, res) => {
    try {
        const { project, task } = req.query;
        const filter = {};
        if (project)
            filter.project = project;
        if (task)
            filter.task = task;
        const files = await File_1.default.find(filter)
            .populate('project', 'projectName')
            .populate('task', 'title')
            .populate('uploadedBy', 'name email')
            .sort({ uploadedAt: -1 });
        res.json(files);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/files
// @desc    Create file record (actual file upload should be handled separately with multer)
// @access  Private
router.post('/', auth_1.auth, [
    (0, express_validator_1.body)('fileName').trim().notEmpty().withMessage('File name is required'),
    (0, express_validator_1.body)('fileUrl').trim().notEmpty().withMessage('File URL is required')
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            res.status(400).json({ errors: errors.array() });
            return;
        }
        const authReq = req;
        const file = new File_1.default({
            ...req.body,
            uploadedBy: authReq.user._id
        });
        await file.save();
        await file.populate([
            { path: 'project', select: 'projectName' },
            { path: 'task', select: 'title' },
            { path: 'uploadedBy', select: 'name email' }
        ]);
        res.status(201).json(file);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   DELETE /api/files/:id
// @desc    Delete file
// @access  Private
router.delete('/:id', auth_1.auth, async (req, res) => {
    try {
        const file = await File_1.default.findById(req.params.id);
        if (!file) {
            res.status(404).json({ message: 'File not found' });
            return;
        }
        const authReq = req;
        // Users can only delete their own files (unless admin/manager)
        const isManager = authReq.user.role === 'admin' || authReq.user.role === 'manager';
        const isOwner = file.uploadedBy.toString() === authReq.user._id.toString();
        if (!isManager && !isOwner) {
            res.status(403).json({ message: 'Access denied' });
            return;
        }
        await File_1.default.findByIdAndDelete(req.params.id);
        res.json({ message: 'File deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;
//# sourceMappingURL=files.js.map