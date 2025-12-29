import mongoose, { Schema } from 'mongoose';
import { IFile } from '../types';

const FileSchema = new Schema<IFile>({
  fileName: {
    type: String,
    required: true
  },
  fileUrl: {
    type: String,
    required: true
  },
  project: {
    type: Schema.Types.ObjectId,
    ref: 'Project'
  },
  task: {
    type: Schema.Types.ObjectId,
    ref: 'Task'
  },
  uploadedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
FileSchema.index({ project: 1 });
FileSchema.index({ task: 1 });

export default mongoose.model<IFile>('File', FileSchema);

