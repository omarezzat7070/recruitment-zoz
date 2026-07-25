const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/auth');
const ctrl = require('../controllers/unitManagerController');

router.use(protect, restrictTo('unitManager'));

router.get('/team-leaders/pending', ctrl.getPendingTeamLeaders);
router.post('/team-leaders/:id/approve', ctrl.approveTeamLeader);
router.post('/team-leaders/:id/reject', ctrl.rejectTeamLeader);
router.delete('/team-leaders/:id', ctrl.removeTeamLeader);
router.get('/team-leaders', ctrl.getAllTeamLeaders);

router.get('/recruiters', ctrl.getAllRecruiters);

router.put('/users/:id/balance', ctrl.updateBalance);

router.get('/forms', ctrl.getAllForms);
router.get('/forms/rejected', ctrl.getRejectedForms);
router.get('/forms/accepted', ctrl.getAcceptedForms);
router.get('/forms/other-unit-managers', ctrl.getOtherUnitManagerForms);
router.get('/forms/:id', ctrl.getForm);
router.put('/forms/:id', ctrl.updateForm);

module.exports = router;
