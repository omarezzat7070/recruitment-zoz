const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    phoneNumber: {
      type: String,
      trim: true,
      default: ''
    },
    password: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ['unitManager', 'teamLeader', 'recruiter'],
      required: true
    },
    // Unit managers are auto-approved. Team leaders need unit manager approval.
    // Recruiters need team leader approval.
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    // Balance set by the unit manager. Applies to teamLeader and recruiter roles.
    balance: {
      type: Number,
      default: 0
    },
    // Free-text name typed at signup, used to route approval requests.
    // Recruiter -> typed the name of their team leader.
    teamLeaderName: {
      type: String,
      trim: true,
      default: ''
    },
    // Team leader -> typed the name of their unit manager.
    unitManagerName: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
