const mongoose = require('mongoose');

const TimeLogSchema = new mongoose.Schema({
  task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Task",
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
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

module.exports = mongoose.model('TimeLog', TimeLogSchema);

