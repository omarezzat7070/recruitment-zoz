const escapeRegex = require('../utils/escapeRegex');
const User = require('../models/User');
const CandidateForm = require('../models/CandidateForm');

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    status: user.status,
    balance: user.balance,
    teamLeaderName: user.teamLeaderName,
    createdAt: user.createdAt
  };
}

// GET /api/team-leader/recruiters/pending
async function getPendingRecruiters(req, res) {
  const pending = await User.find({
    role: 'recruiter',
    status: 'pending',
    teamLeaderName: { $regex: `^${escapeRegex(req.user.name)}$`, $options: 'i' }
  }).sort({ createdAt: -1 });

  res.json({ recruiters: pending.map(publicUser) });
}

// POST /api/team-leader/recruiters/:id/approve
async function approveRecruiter(req, res) {
  const recruiter = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'recruiter' },
    { status: 'approved' },
    { new: true }
  );

  if (!recruiter) return res.status(404).json({ message: 'Recruiter not found.' });

  res.json({ message: `${recruiter.name} approved.`, recruiter: publicUser(recruiter) });
}

// POST /api/team-leader/recruiters/:id/reject
async function rejectRecruiter(req, res) {
  const recruiter = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'recruiter' },
    { status: 'rejected' },
    { new: true }
  );

  if (!recruiter) return res.status(404).json({ message: 'Recruiter not found.' });

  res.json({ message: `${recruiter.name} rejected.`, recruiter: publicUser(recruiter) });
}

// DELETE /api/team-leader/recruiters/:id
async function removeRecruiter(req, res) {
  const recruiter = await User.findOneAndDelete({ _id: req.params.id, role: 'recruiter' });

  if (!recruiter) return res.status(404).json({ message: 'Recruiter not found.' });

  res.json({ message: `${recruiter.name} removed.` });
}

// GET /api/team-leader/recruiters
// All recruiters that belong to this team leader (any status)
async function getMyRecruiters(req, res) {
  const recruiters = await User.find({
    role: 'recruiter',
    teamLeaderName: { $regex: `^${escapeRegex(req.user.name)}$`, $options: 'i' }
  }).sort({ createdAt: -1 });

  res.json({ recruiters: recruiters.map(publicUser) });
}

// GET /api/team-leader/forms
// All candidate forms submitted by recruiters on this team leader's team
async function getMyForms(req, res) {
  const forms = await CandidateForm.find({
    teamLeaderName: { $regex: `^${escapeRegex(req.user.name)}$`, $options: 'i' }
  }).sort({ createdAt: -1 });

  res.json({ forms });
}

// GET /api/team-leader/forms/accepted
async function getAcceptedForms(req, res) {
  const forms = await CandidateForm.find({
    teamLeaderName: { $regex: `^${escapeRegex(req.user.name)}$`, $options: 'i' },
    decision: 'accepted'
  }).sort({ updatedAt: -1 });

  res.json({ forms });
}

// GET /api/team-leader/forms/:id
async function getForm(req, res) {
  const form = await CandidateForm.findOne({
    _id: req.params.id,
    teamLeaderName: { $regex: `^${escapeRegex(req.user.name)}$`, $options: 'i' }
  });

  if (!form) return res.status(404).json({ message: 'Form not found.' });
  res.json({ form });
}

// PUT /api/team-leader/forms/:id
// Team leader can modify the shared candidate form, same as unit manager
async function updateForm(req, res) {
  const editableFields = [
    'candidateName', 'onlineInterviewTime', 'onlineInterviewNotes',
    'offlineInterviewTime', 'offlineInterviewNotes', 'batchTime',
    'phoneNumber', 'whatsappNumber', 'offer', 'experience', 'voiceLink',
    'unitManagerName', 'notes', 'feedback', 'stage', 'decision'
  ];

  const updates = {};
  editableFields.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const form = await CandidateForm.findOneAndUpdate(
    { _id: req.params.id, teamLeaderName: { $regex: `^${escapeRegex(req.user.name)}$`, $options: 'i' } },
    updates,
    { new: true }
  );

  if (!form) return res.status(404).json({ message: 'Form not found.' });

  res.json({ message: 'Form updated.', form });
}

module.exports = {
  getPendingRecruiters,
  approveRecruiter,
  rejectRecruiter,
  removeRecruiter,
  getMyRecruiters,
  getMyForms,
  getAcceptedForms,
  getForm,
  updateForm
};
