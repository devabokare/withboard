import { Router, Request, Response } from 'express';
import { upload } from '../services/storage.service';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.post('/upload', authMiddleware, upload.single('file'), (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }
  
  // Return the S3 URL
  const fileUrl = (req.file as any).location;
  res.json({ url: fileUrl });
});

export default router;
