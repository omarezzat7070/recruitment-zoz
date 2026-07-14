const mongoose = require('mongoose');

// Returns a GridFSBucket bound to the current mongoose connection.
// Used to store/read CV files directly inside MongoDB Atlas.
function getBucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'cvFiles'
  });
}

module.exports = getBucket;
