const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/auth');
const ctrl = require('../controllers/teamLeaderController');

router.use(protect, restrictTo('teamLeader'));

router.get('/recruiters/pending', ctrl.getPendingRecruiters);
router.post('/recruiters/:id/approve', ctrl.approveRecruiter);
router.post('/recruiters/:id/reject', ctrl.rejectRecruiter);
router.get('/recruiters', ctrl.getMyRecruiters);

router.get('/forms', ctrl.getMyForms);
router.get('/forms/:id', ctrl.getForm);
router.put('/forms/:id', ctrl.updateForm);

module.exports = router;
