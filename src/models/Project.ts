import mongoose, { Schema } from 'mongoose';
import { IProject, ProjectStatus } from '../types';

const ProjectSchema = new Schema<IProject>({
  projectName: {
    type: String,
    required: true
  },
  description: String,
  client: {
    type: Schema.Types.ObjectId,
    ref: 'Client',
    required: true
  },
  projectManager: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  teamMembers: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  status: {
    type: String,
    enum: ['planning', 'in-progress', 'completed', 'on-hold'] as ProjectStatus[],
    default: 'planning'
  },
  startDate: Date,
  endDate: Date,
  budget: Number,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
ProjectSchema.index({ client: 1 });
ProjectSchema.index({ projectManager: 1 });
ProjectSchema.index({ status: 1 });

export default mongoose.model<IProject>('Project', ProjectSchema);

