import mongoose, { Schema } from 'mongoose';
import { IClient, ClientStatus } from '../types';

const ClientSchema = new Schema<IClient>({
  companyName: {
    type: String,
    required: true
  },
  contactPerson: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  phone: String,
  address: String,
  industry: String,
  status: {
    type: String,
    enum: ['active', 'inactive', 'prospect'] as ClientStatus[],
    default: 'active'
  },
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
ClientSchema.index({ email: 1 });
ClientSchema.index({ status: 1 });

export default mongoose.model<IClient>('Client', ClientSchema);

