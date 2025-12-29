import mongoose, { Schema } from 'mongoose';
import { ITask, TaskPriority, TaskStatus } from '../types';

const TaskSchema = new Schema<ITask>({
  title: {
    type: String,
    required: true
  },
  description: String,
  project: {
    type: Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  assignedTo: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'] as TaskPriority[],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['todo', 'in-progress', 'review', 'done'] as TaskStatus[],
    default: 'todo'
  },
  dueDate: Date,
  estimatedHours: Number,
  actualHours: Number,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
TaskSchema.index({ project: 1 });
TaskSchema.index({ assignedTo: 1 });
TaskSchema.index({ status: 1 });

export default mongoose.model<ITask>('Task', TaskSchema);

