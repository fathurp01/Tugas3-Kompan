const { S3Client } = require('@aws-sdk/client-s3');

const region = process.env.AWS_REGION;
const bucketName = process.env.AWS_BUCKET_NAME;

const clientConfig = { region };
if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
  clientConfig.credentials = {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  };
}

const s3Client = new S3Client(clientConfig);

const buildPublicUrl = (key) => {
  return `https://${bucketName}.s3.${region}.amazonaws.com/${encodeURI(key)}`;
};

module.exports = {
  s3Client,
  bucketName,
  region,
  buildPublicUrl
};
