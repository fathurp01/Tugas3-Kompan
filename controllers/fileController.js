const { PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');

const pool = require('../config/database');
const {
  s3Client,
  bucketName,
  region,
  buildPublicUrl
} = require('../config/s3');

const isS3Configured = () => {
  return Boolean(bucketName && region);
};

const sanitizeFileName = (name) => {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
};

const generateObjectKey = (originalName) => {
  const safeName = sanitizeFileName(originalName);
  return `${Date.now()}-${Math.round(Math.random() * 1e9)}-${safeName}`;
};

const uploadFile = async (req, res) => {
  try {
    if (!isS3Configured()) {
      return res.status(500).json({
        message: 'S3 configuration is missing. Check AWS_REGION and AWS_BUCKET_NAME.'
      });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded.' });
    }

    const objectKey = generateObjectKey(req.file.originalname);

    await s3Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: objectKey,
        Body: req.file.buffer,
        ContentType: req.file.mimetype
      })
    );

    const fileUrl = buildPublicUrl(objectKey);
    const fileSizeBytes = req.file.size;

    const [result] = await pool.execute(
      `INSERT INTO files (file_name, file_url, s3_key, file_size, upload_date)
       VALUES (?, ?, ?, ?, NOW())`,
      [req.file.originalname, fileUrl, objectKey, fileSizeBytes]
    );

    return res.status(201).json({
      message: 'File uploaded successfully.',
      file: {
        id: result.insertId,
        file_name: req.file.originalname,
        file_url: fileUrl,
        file_size: fileSizeBytes,
        upload_date: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    return res.status(500).json({ message: 'Failed to upload file.' });
  }
};

const getFiles = async (_req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, file_name, file_url, file_size, upload_date
       FROM files
       ORDER BY upload_date DESC`
    );

    return res.status(200).json(rows);
  } catch (error) {
    console.error('Get files error:', error);
    return res.status(500).json({ message: 'Failed to fetch files.' });
  }
};

const deleteFile = async (req, res) => {
  try {
    const fileId = Number(req.params.id);

    if (!Number.isInteger(fileId) || fileId <= 0) {
      return res.status(400).json({ message: 'Invalid file id.' });
    }

    const [rows] = await pool.execute(
      'SELECT id, s3_key FROM files WHERE id = ?',
      [fileId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'File not found.' });
    }

    const fileToDelete = rows[0];

    if (!isS3Configured()) {
      return res.status(500).json({
        message: 'S3 configuration is missing. Check AWS_REGION and AWS_BUCKET_NAME.'
      });
    }

    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: fileToDelete.s3_key
      })
    );

    await pool.execute('DELETE FROM files WHERE id = ?', [fileId]);

    return res.status(200).json({ message: 'File deleted successfully.' });
  } catch (error) {
    console.error('Delete file error:', error);
    return res.status(500).json({ message: 'Failed to delete file.' });
  }
};

module.exports = {
  uploadFile,
  getFiles,
  deleteFile
};
