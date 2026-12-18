import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';

const router = Router();
const upload = multer({ limits: { fileSize: 25 * 1024 * 1024 } }); // Max 25MB

const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;

let isCloudinaryConfigured = false;
if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET
  });
  isCloudinaryConfigured = true;
}

// Media Upload Route
router.post('/upload', requireAuth, upload.single('file'), async (req: any, res) => {
  try {
    if (!req.file) {
       res.status(400).json({ message: 'No file uploaded' });
       return;
    }

    const { mimetype, originalname, buffer } = req.file;

    // File validation
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'video/mp4'];
    if (!allowedTypes.includes(mimetype)) {
       res.status(400).json({ message: 'Invalid file type. Supported types: JPG, PNG, WEBP, PDF, MP4.' });
       return;
    }

    if (isCloudinaryConfigured) {
      // Upload to Cloudinary using streaming
      const uploadStream = () => {
        return new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { 
              resource_type: 'auto',
              folder: 'quick-hindi-lms'
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          stream.end(buffer);
        });
      };

      const result: any = await uploadStream();
      res.json({ url: result.secure_url, publicId: result.public_id });
    } else {
      if (process.env.NODE_ENV !== 'production') {
        const mockUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${originalname}&backgroundColor=000000`;
        res.json({ url: mockUrl, publicId: `mock_${Date.now()}` });
        return;
      }
      res.status(500).json({ message: 'Cloudinary is not configured on the server. Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET.' });
      return;
    }
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Delete media route
router.delete('/delete/:publicId', requireAuth, async (req, res) => {
  try {
    const { publicId } = req.params;
    if (isCloudinaryConfigured && !publicId.startsWith('mock_')) {
      await cloudinary.uploader.destroy(publicId);
    }
    res.json({ message: 'Media resource successfully deleted' });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
