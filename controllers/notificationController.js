const escapeRegex = require('../utils/escapeRegex');
const CandidateForm = require('../models/CandidateForm');

// GET /api/notifications
// Returns candidates who have an online or offline interview scheduled
// within the next 24 hours, scoped to what the logged in user can see.
async function getNotifications(req, res) {
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const timeWindow = { $gte: now, $lte: in24h };

  let scope = {};
  if (req.user.role === 'recruiter') {
    scope = { recruiter: req.user._id };
  } else if (req.user.role === 'teamLeader') {
    scope = { teamLeaderName: { $regex: `^${escapeRegex(req.user.name)}$`, $options: 'i' } };
  }
  // unitManager sees everything - no extra scope filter

  const forms = await CandidateForm.find({
    ...scope,
    $or: [
      { onlineInterviewTime: timeWindow },
      { offlineInterviewTime: timeWindow }
    ]
  }).sort({ onlineInterviewTime: 1, offlineInterviewTime: 1 });

  const notifications = [];
  forms.forEach((form) => {
    if (form.onlineInterviewTime && form.onlineInterviewTime >= now && form.onlineInterviewTime <= in24h) {
      notifications.push({
        formId: form._id,
        candidateName: form.candidateName,
        type: 'Online interview',
        time: form.onlineInterviewTime
      });
    }
    if (form.offlineInterviewTime && form.offlineInterviewTime >= now && form.offlineInterviewTime <= in24h) {
      notifications.push({
        formId: form._id,
        candidateName: form.candidateName,
        type: 'Offline interview',
        time: form.offlineInterviewTime
      });
    }
  });

  notifications.sort((a, b) => new Date(a.time) - new Date(b.time));

  res.json({ count: notifications.length, notifications });
}

module.exports = { getNotifications };
