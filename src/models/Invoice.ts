import mongoose, { Schema } from 'mongoose';
import { IInvoice, InvoiceStatus } from '../types';

const InvoiceSchema = new Schema<IInvoice>({
  invoiceNumber: {
    type: String,
    unique: true,
    required: true
  },
  client: {
    type: Schema.Types.ObjectId,
    ref: 'Client',
    required: true
  },
  project: {
    type: Schema.Types.ObjectId,
    ref: 'Project'
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'paid', 'overdue'] as InvoiceStatus[],
    default: 'pending'
  },
  dueDate: Date,
  issuedDate: {
    type: Date,
    default: Date.now
  },
  items: [{
    description: String,
    quantity: Number,
    rate: Number,
    amount: Number
  }]
});

// Indexes
InvoiceSchema.index({ client: 1 });
InvoiceSchema.index({ status: 1 });
InvoiceSchema.index({ invoiceNumber: 1 });

export default mongoose.model<IInvoice>('Invoice', InvoiceSchema);

