import mongoose, { Schema } from 'mongoose';
import { ITimeLog } from '../types';

const TimeLogSchema = new Schema<ITimeLog>({
  task: {
    type: Schema.Types.ObjectId,
    ref: 'Task',
    required: true
  },
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  hoursWorked: {
    type: Number,
    required: true,
    min: 0
  },
  workDate: {
    type: Date,
    default: Date.now
  },
  description: String
});

// Indexes
TimeLogSchema.index({ task: 1 });
TimeLogSchema.index({ user: 1 });
TimeLogSchema.index({ workDate: 1 });

export default mongoose.model<ITimeLog>('TimeLog', TimeLogSchema);

