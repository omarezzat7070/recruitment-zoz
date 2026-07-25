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
    unitManagerName: user.unitManagerName,
    createdAt: user.createdAt
  };
}

// GET /api/unit-manager/team-leaders/pending
// Team leaders who typed this unit manager's name at signup and are awaiting approval
async function getPendingTeamLeaders(req, res) {
  const pending = await User.find({
    role: 'teamLeader',
    status: 'pending',
    unitManagerName: { $regex: `^${escapeRegex(req.user.name)}$`, $options: 'i' }
  }).sort({ createdAt: -1 });

  res.json({ teamLeaders: pending.map(publicUser) });
}

// POST /api/unit-manager/team-leaders/:id/approve
async function approveTeamLeader(req, res) {
  const teamLeader = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'teamLeader' },
    { status: 'approved' },
    { new: true }
  );

  if (!teamLeader) {
    return res.status(404).json({ message: 'Team leader not found.' });
  }

  res.json({ message: `${teamLeader.name} approved.`, teamLeader: publicUser(teamLeader) });
}

// POST /api/unit-manager/team-leaders/:id/reject
async function rejectTeamLeader(req, res) {
  const teamLeader = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'teamLeader' },
    { status: 'rejected' },
    { new: true }
  );

  if (!teamLeader) {
    return res.status(404).json({ message: 'Team leader not found.' });
  }

  res.json({ message: `${teamLeader.name} rejected.`, teamLeader: publicUser(teamLeader) });
}

// DELETE /api/unit-manager/team-leaders/:id
async function removeTeamLeader(req, res) {
  const teamLeader = await User.findOneAndDelete({ _id: req.params.id, role: 'teamLeader' });

  if (!teamLeader) {
    return res.status(404).json({ message: 'Team leader not found.' });
  }

  res.json({ message: `${teamLeader.name} removed.` });
}

// GET /api/unit-manager/team-leaders
async function getAllTeamLeaders(req, res) {
  const teamLeaders = await User.find({ role: 'teamLeader' }).sort({ createdAt: -1 });
  res.json({ teamLeaders: teamLeaders.map(publicUser) });
}

// GET /api/unit-manager/recruiters
async function getAllRecruiters(req, res) {
  const recruiters = await User.find({ role: 'recruiter' }).sort({ createdAt: -1 });
  res.json({ recruiters: recruiters.map(publicUser) });
}

// PUT /api/unit-manager/users/:id/balance  { balance }
async function updateBalance(req, res) {
  if (req.user.role !== 'unitManager') {
    return res.status(403).json({ message: 'Only the unit manager can set balances.' });
  }

  const { balance } = req.body;

  if (balance === undefined || isNaN(Number(balance))) {
    return res.status(400).json({ message: 'A numeric balance is required.' });
  }

  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: { $in: ['teamLeader', 'recruiter'] } },
    { balance: Number(balance) },
    { new: true }
  );

  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  res.json({ message: `Balance updated for ${user.name}.`, user: publicUser(user) });
}

// GET /api/unit-manager/forms
async function getAllForms(req, res) {
  const forms = await CandidateForm.find().sort({ createdAt: -1 });
  res.json({ forms });
}

// GET /api/unit-manager/forms/rejected
async function getRejectedForms(req, res) {
  const forms = await CandidateForm.find({ decision: 'rejected' }).sort({ createdAt: -1 });
  res.json({ forms });
}

// GET /api/unit-manager/forms/accepted
async function getAcceptedForms(req, res) {
  const forms = await CandidateForm.find({ decision: 'accepted' }).sort({ updatedAt: -1 });
  res.json({ forms });
}

// GET /api/unit-manager/forms/other-unit-managers
async function getOtherUnitManagerForms(req, res) {
  const forms = await CandidateForm.find({
    unitManagerName: { $exists: true, $ne: '', $ne: req.user.name }
  }).sort({ createdAt: -1 });

  const groupedForms = Object.values(forms.reduce((acc, form) => {
    const name = form.unitManagerName || 'Unknown';
    if (!acc[name]) acc[name] = [];
    acc[name].push(form);
    return acc;
  }, {})).map((group) => ({
    unitManagerName: group[0].unitManagerName || 'Unknown',
    forms: group
  }));

  res.json({ forms, groupedForms });
}

// GET /api/unit-manager/forms/:id
async function getForm(req, res) {
  const form = await CandidateForm.findById(req.params.id);
  if (!form) return res.status(404).json({ message: 'Form not found.' });
  res.json({ form });
}

// PUT /api/unit-manager/forms/:id
// Unit manager can edit any field on the shared candidate form, including
// the recruiter's original inputs plus notes / feedback / stage.
async function updateForm(req, res) {
  const editableFields = [
    'candidateName', 'onlineInterviewTime', 'onlineInterviewNotes',
    'offlineInterviewTime', 'offlineInterviewNotes', 'batchTime',
    'phoneNumber', 'whatsappNumber', 'offer', 'experience', 'voiceLink',
    'teamLeaderName', 'unitManagerName', 'notes', 'feedback', 'stage',
    'decision'
  ];

  const updates = {};
  editableFields.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const form = await CandidateForm.findByIdAndUpdate(req.params.id, updates, { new: true });
  if (!form) return res.status(404).json({ message: 'Form not found.' });

  res.json({ message: 'Form updated.', form });
}

module.exports = {
  getPendingTeamLeaders,
  approveTeamLeader,
  rejectTeamLeader,
  removeTeamLeader,
  getAllTeamLeaders,
  getAllRecruiters,
  updateBalance,
  getAllForms,
  getRejectedForms,
  getAcceptedForms,
  getOtherUnitManagerForms,
  getForm,
  updateForm
};
