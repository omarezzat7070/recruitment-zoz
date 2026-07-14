const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { downloadFile } = require('../controllers/fileController');

router.get('/:id', protect, downloadFile);

module.exports = router;
