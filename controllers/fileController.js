const mongoose = require('mongoose');
const getBucket = require('../utils/gridfs');

// GET /api/files/:id
async function downloadFile(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid file id.' });
    }

    const bucket = getBucket();
    const fileId = new mongoose.Types.ObjectId(req.params.id);

    const files = await bucket.find({ _id: fileId }).toArray();
    if (!files.length) {
      return res.status(404).json({ message: 'File not found.' });
    }

    res.set('Content-Disposition', `inline; filename="${files[0].filename}"`);
    bucket.openDownloadStream(fileId)
      .on('error', () => res.status(404).json({ message: 'File not found.' }))
      .pipe(res);
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong fetching the file.', error: err.message });
  }
}

module.exports = { downloadFile };
