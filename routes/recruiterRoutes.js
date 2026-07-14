const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/auth');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/recruiterController');

router.use(protect, restrictTo('recruiter'));

router.post('/forms', upload.single('cv'), ctrl.createForm);
router.get('/forms', ctrl.getMyForms);
router.get('/forms/:id', ctrl.getForm);
router.put('/forms/:id', upload.single('cv'), ctrl.updateForm);

module.exports = router;
