const { Readable } = require('stream');
const CandidateForm = require('../models/CandidateForm');
const getBucket = require('../utils/gridfs');

// Streams a buffer into GridFS and resolves with the new file's _id
function storeCvBuffer(buffer, filename) {
  return new Promise((resolve, reject) => {
    const bucket = getBucket();
    const uploadStream = bucket.openUploadStream(filename);
    Readable.from(buffer).pipe(uploadStream)
      .on('error', reject)
      .on('finish', () => resolve(uploadStream.id));
  });
}

function deleteCvFile(fileId) {
  if (!fileId) return Promise.resolve();
  const bucket = getBucket();
  return bucket.delete(fileId).catch(() => {
    // File may already be gone - not a fatal error
  });
}

// POST /api/recruiter/forms
async function createForm(req, res) {
  try {
    const {
      candidateName, onlineInterviewTime, onlineInterviewNotes,
      offlineInterviewTime, offlineInterviewNotes, batchTime,
      phoneNumber, whatsappNumber, offer, experience, voiceLink,
      teamLeaderName, unitManagerName
    } = req.body;

    if (!candidateName) {
      return res.status(400).json({ message: 'Candidate name is required.' });
    }

    let cvFileId = null;
    let cvFileName = '';
    if (req.file) {
      cvFileId = await storeCvBuffer(req.file.buffer, req.file.originalname);
      cvFileName = req.file.originalname;
    }

    const form = await CandidateForm.create({
      recruiter: req.user._id,
      recruiterName: req.user.name,
      candidateName,
      onlineInterviewTime: onlineInterviewTime || null,
      onlineInterviewNotes: onlineInterviewNotes || '',
      offlineInterviewTime: offlineInterviewTime || null,
      offlineInterviewNotes: offlineInterviewNotes || '',
      batchTime: batchTime || null,
      phoneNumber: phoneNumber || '',
      whatsappNumber: whatsappNumber || '',
      offer: offer || '',
      experience: experience || '',
      voiceLink: voiceLink || '',
      teamLeaderName: teamLeaderName || req.user.teamLeaderName || '',
      unitManagerName: unitManagerName || '',
      cvFileId,
      cvFileName
    });

    res.status(201).json({ message: 'Candidate form submitted.', form });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong submitting the form.', error: err.message });
  }
}

// GET /api/recruiter/forms
async function getMyForms(req, res) {
  const forms = await CandidateForm.find({ recruiter: req.user._id }).sort({ createdAt: -1 });
  res.json({ forms });
}

// GET /api/recruiter/forms/:id
async function getForm(req, res) {
  const form = await CandidateForm.findOne({ _id: req.params.id, recruiter: req.user._id });
  if (!form) return res.status(404).json({ message: 'Form not found.' });
  res.json({ form });
}

// PUT /api/recruiter/forms/:id
async function updateForm(req, res) {
  try {
    const editableFields = [
      'candidateName', 'onlineInterviewTime', 'onlineInterviewNotes',
      'offlineInterviewTime', 'offlineInterviewNotes', 'batchTime',
      'phoneNumber', 'whatsappNumber', 'offer', 'experience', 'voiceLink',
      'teamLeaderName', 'unitManagerName'
    ];

    const form = await CandidateForm.findOne({ _id: req.params.id, recruiter: req.user._id });
    if (!form) return res.status(404).json({ message: 'Form not found.' });

    editableFields.forEach((field) => {
      if (req.body[field] !== undefined) form[field] = req.body[field];
    });

    if (req.file) {
      await deleteCvFile(form.cvFileId);
      form.cvFileId = await storeCvBuffer(req.file.buffer, req.file.originalname);
      form.cvFileName = req.file.originalname;
    }

    await form.save();
    res.json({ message: 'Form updated.', form });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong updating the form.', error: err.message });
  }
}

module.exports = { createForm, getMyForms, getForm, updateForm };
