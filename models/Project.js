const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema({
  projectName: {
    type: String,
    required: true
  },
  description: String,
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Client",
    required: true
  },
  projectManager: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  teamMembers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],
  status: {
    type: String,
    enum: ["planning", "in-progress", "completed", "on-hold"],
    default: "planning"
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

module.exports = mongoose.model('Project', ProjectSchema);

