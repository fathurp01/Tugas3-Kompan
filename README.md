# Cloud Storage App

A full-stack mini cloud storage web application (similar to a simplified Google Drive) built with Node.js, Express, Amazon S3, and Amazon RDS MySQL.

## Features

- Upload files from browser to Amazon S3
- Store metadata in Amazon RDS MySQL
- List files in a table UI
- Preview files in browser (image, pdf, mp4, text)
- Download files
- Delete files from S3 and MySQL

## Tech Stack

- Backend: Node.js, Express.js, AWS SDK v3, Multer, MySQL2, dotenv
- Frontend: HTML, Bootstrap 5, Vanilla JavaScript (fetch API)

## Project Structure

```text
cloud-storage-app/
  server.js
  package.json
  .env
  config/
    s3.js
    database.js
  routes/
    fileRoutes.js
  controllers/
    fileController.js
  public/
    index.html
    preview.html
    app.js
    preview.js
    style.css
  uploads/
```

## API Endpoints

- `POST /upload` Upload file to S3 and save metadata in MySQL
- `GET /files` Return all file metadata
- `DELETE /files/:id` Delete file from S3 and MySQL
- `GET /health` Health check

## Database Schema (RDS MySQL)

Run this SQL on your Amazon RDS MySQL database:

```sql
CREATE TABLE IF NOT EXISTS files (
  id INT AUTO_INCREMENT PRIMARY KEY,
  file_name VARCHAR(255) NOT NULL,
  file_url TEXT NOT NULL,
  s3_key VARCHAR(512) NOT NULL,
  file_size BIGINT NOT NULL,
  upload_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

## Environment Variables

Set values in `.env`:

```env
PORT=3000

AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=YOUR_AWS_ACCESS_KEY
AWS_SECRET_ACCESS_KEY=YOUR_AWS_SECRET_KEY
AWS_BUCKET_NAME=your-s3-bucket-name

DB_HOST=your-rds-endpoint.amazonaws.com
DB_USER=admin
DB_PASSWORD=your-db-password
DB_NAME=cloud_storage
DB_PORT=3306
```

## Install and Run

1. Install dependencies:

```bash
npm install
```

2. Start the server:

```bash
npm start
```

3. Open app:

```text
http://localhost:3000
```

## AWS Configuration Notes

### S3 setup

- Create an S3 bucket in your target region
- Set bucket policy/CORS to allow browser read access for previews and downloads
- Ensure your credentials or EC2 IAM role has permissions:
  - `s3:PutObject`
  - `s3:GetObject`
  - `s3:DeleteObject`

Example minimal CORS (adjust origin for production):

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedOrigins": ["*"],
    "ExposeHeaders": []
  }
]
```

### RDS MySQL setup

- Create an RDS MySQL instance
- Add inbound rule in RDS security group to allow MySQL port (3306) from EC2 security group
- Create database and `files` table
- Set `.env` DB values with endpoint and credentials

### EC2 deployment context

- Deploy this app on EC2 instance
- Install Node.js (LTS)
- Clone/copy project to EC2
- Run `npm install`
- Configure `.env`
- Run `npm start` (or use process manager like PM2 in production)
- Ensure EC2 security group allows HTTP port used by the app (for example 80/3000)

## Production Tips

- Prefer using EC2 IAM role instead of static AWS keys in `.env`
- Use HTTPS (ALB/Nginx + ACM certificate)
- Restrict S3 bucket policy and CORS to your domain
- Use PM2 or systemd for process management
