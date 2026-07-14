const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  signupUnitManager,
  signupTeamLeader,
  signupRecruiter,
  login,
  getMe
} = require('../controllers/authController');

router.post('/signup/unit-manager', signupUnitManager);
router.post('/signup/team-leader', signupTeamLeader);
router.post('/signup/recruiter', signupRecruiter);
router.post('/login', login);
router.get('/me', protect, getMe);

module.exports = router;
