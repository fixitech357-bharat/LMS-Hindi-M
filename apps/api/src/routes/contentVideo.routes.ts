import { Router } from 'express';
import { requireAuth, requireRole, AuthRequest } from '../middlewares/auth';
import { ContentVideo } from '../models/ContentVideo';
import { Role } from '@xtutiraiseup/shared';

const router = Router();

function parseEmbedUrl(url: string): { embedUrl: string; platform: 'YouTube' | 'Instagram'; thumbnailUrl: string } {
  let embedUrl = url;
  let platform: 'YouTube' | 'Instagram' = 'YouTube';
  let thumbnailUrl = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1000';

  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    platform = 'YouTube';
    let videoId = '';
    if (url.includes('v=')) {
      videoId = url.split('v=')[1]?.split('&')[0] || '';
    } else if (url.includes('shorts/')) {
      videoId = url.split('shorts/')[1]?.split('?')[0] || '';
    } else if (url.includes('youtu.be/')) {
      videoId = url.split('youtu.be/')[1]?.split('?')[0] || '';
    }
    if (videoId) {
      embedUrl = `https://www.youtube.com/embed/${videoId}`;
      thumbnailUrl = `https://img.youtube.com/vi/${videoId}/0.jpg`;
    }
  } else if (url.includes('instagram.com')) {
    platform = 'Instagram';
    const cleanUrl = url.endsWith('/') ? url.slice(0, -1) : url;
    embedUrl = `${cleanUrl}/embed`;
    thumbnailUrl = 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?q=80&w=1000';
  }

  return { embedUrl, platform, thumbnailUrl };
}

// Get All Videos
router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const query: any = {};
    // Students only see Active videos
    if (req.user?.role === Role.STUDENT) {
      query.status = 'Active';
    }
    const videos = await ContentVideo.find(query).sort({ createdAt: -1 });
    res.json(videos);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Create Video Link
router.post('/', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req: AuthRequest, res) => {
  try {
    const { title, description, videoUrl, category, courseId, lessonId, isPremium, status } = req.body;
    if (!title || !description || !videoUrl || !category) {
      res.status(400).json({ message: 'Missing required parameters' });
      return;
    }

    const { embedUrl, platform, thumbnailUrl } = parseEmbedUrl(videoUrl);

    const video = new ContentVideo({
      title,
      description,
      platform,
      videoUrl,
      embedUrl,
      thumbnailUrl,
      category,
      courseId,
      lessonId,
      isPremium: isPremium || false,
      status: status || 'Active',
      createdBy: req.user?.id || 'System'
    });

    await video.save();
    res.status(201).json(video);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Bulk Import Video Links
router.post('/import', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req: AuthRequest, res) => {
  try {
    const { links, category } = req.body;
    if (!Array.isArray(links) || links.length === 0) {
      res.status(400).json({ message: 'Payload must contain a non-empty array of links.' });
      return;
    }

    const insertedVideos = [];
    for (const link of links) {
      if (!link.url || !link.title) continue;

      const { embedUrl, platform, thumbnailUrl } = parseEmbedUrl(link.url);

      const video = new ContentVideo({
        title: link.title,
        description: link.description || `Imported ${platform} content link.`,
        platform,
        videoUrl: link.url,
        embedUrl,
        thumbnailUrl,
        category: category || 'General',
        isPremium: false,
        status: 'Active',
        createdBy: req.user?.id || 'System'
      });

      await video.save();
      insertedVideos.push(video);
    }

    res.status(201).json({ message: 'Bulk import successful', count: insertedVideos.length, data: insertedVideos });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Update Video Link
router.put('/:id', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req, res) => {
  try {
    const { title, description, videoUrl, category, courseId, lessonId, isPremium, status } = req.body;
    const video = await ContentVideo.findById(req.params.id);
    if (!video) {
      res.status(404).json({ message: 'Video not found' });
      return;
    }

    if (title) video.title = title;
    if (description) video.description = description;
    if (category) video.category = category;
    if (courseId) video.courseId = courseId;
    if (lessonId) video.lessonId = lessonId;
    if (isPremium !== undefined) video.isPremium = isPremium;
    if (status) video.status = status;

    if (videoUrl && videoUrl !== video.videoUrl) {
      const { embedUrl, platform, thumbnailUrl } = parseEmbedUrl(videoUrl);
      video.videoUrl = videoUrl;
      video.platform = platform;
      video.embedUrl = embedUrl;
      video.thumbnailUrl = thumbnailUrl;
    }

    await video.save();
    res.json(video);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Delete Video Link
router.delete('/:id', requireAuth, requireRole([Role.ADMIN, Role.TUTOR, Role.SUPERADMIN]), async (req, res) => {
  try {
    const video = await ContentVideo.findByIdAndDelete(req.params.id);
    if (!video) {
      res.status(404).json({ message: 'Video not found' });
      return;
    }
    res.json({ message: 'Video deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
