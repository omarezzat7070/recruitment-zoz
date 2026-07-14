const mongoose = require('mongoose');

const candidateFormSchema = new mongoose.Schema(
  {
    // The recruiter account that owns/created this form
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    recruiterName: {
      type: String,
      trim: true,
      default: ''
    },
    candidateName: {
      type: String,
      required: true,
      trim: true
    },

    // Interview has two parts: online and offline
    onlineInterviewTime: {
      type: Date,
      default: null
    },
    onlineInterviewNotes: {
      type: String,
      default: ''
    },
    offlineInterviewTime: {
      type: Date,
      default: null
    },
    offlineInterviewNotes: {
      type: String,
      default: ''
    },
    batchTime: {
      type: Date,
      default: null
    },

    // Contact info
    phoneNumber: {
      type: String,
      trim: true,
      default: ''
    },
    whatsappNumber: {
      type: String,
      trim: true,
      default: ''
    },

    // Free-text fields the recruiter can fill with anything
    offer: {
      type: String,
      default: ''
    },
    experience: {
      type: String,
      default: ''
    },
    voiceLink: {
      type: String,
      trim: true,
      default: ''
    },

    // CV attachment, stored in MongoDB via GridFS
    cvFileId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    cvFileName: {
      type: String,
      default: ''
    },

    // Free-text names typed by the recruiter, used to route this form
    // to the right team leader / unit manager dashboards
    teamLeaderName: {
      type: String,
      trim: true,
      default: ''
    },
    unitManagerName: {
      type: String,
      trim: true,
      default: ''
    },

    // Filled in / edited by team leader or unit manager
    notes: {
      type: String,
      default: ''
    },
    feedback: {
      type: String,
      default: ''
    },
    stage: {
      type: String,
      default: ''
    },
    decision: {
      type: String,
      enum: ['accepted', 'rejected', ''],
      default: ''
    }
  },
  { timestamps: true }
);

// Speeds up "find forms belonging to my team" lookups
candidateFormSchema.index({ teamLeaderName: 1 });
candidateFormSchema.index({ unitManagerName: 1 });
candidateFormSchema.index({ recruiter: 1 });

module.exports = mongoose.model('CandidateForm', candidateFormSchema);
