import mongoose, { Schema } from 'mongoose';
import { IComment } from '../types';

const CommentSchema = new Schema<IComment>({
  message: {
    type: String,
    required: true
  },
  task: {
    type: Schema.Types.ObjectId,
    ref: 'Task'
  },
  project: {
    type: Schema.Types.ObjectId,
    ref: 'Project'
  },
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
CommentSchema.index({ task: 1 });
CommentSchema.index({ project: 1 });
CommentSchema.index({ user: 1 });

export default mongoose.model<IComment>('Comment', CommentSchema);

