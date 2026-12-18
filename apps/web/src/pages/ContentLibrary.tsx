import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import { Youtube, Instagram, Plus, Trash2, Edit3, Search, Play, ExternalLink, Sparkles, FileText, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

interface ContentVideo {
  _id: string;
  title: string;
  description: string;
  platform: 'YouTube' | 'Instagram';
  videoUrl: string;
  embedUrl: string;
  thumbnailUrl?: string;
  category: string;
  courseId?: string;
  lessonId?: string;
  isPremium: boolean;
  status: 'Active' | 'Inactive';
}

interface ContentLibraryProps {
  isManageable: boolean;
}

export const ContentLibrary: React.FC<ContentLibraryProps> = ({ isManageable }) => {
  const [videos, setVideos] = useState<ContentVideo[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<'All' | 'YouTube' | 'Instagram'>('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [category, setCategory] = useState('Greetings');
  const [isPremium, setIsPremium] = useState(false);
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [courseId, setCourseId] = useState('');
  const [lessonId, setLessonId] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);

  // Bulk Import state
  const [showImportModal, setShowImportModal] = useState(false);
  const [bulkCategory, setBulkCategory] = useState('Greetings');
  const [bulkText, setBulkText] = useState(''); // Textarea where user pastes comma/new-line separated URLs

  // Viewer state
  const [activeVideo, setActiveVideo] = useState<ContentVideo | null>(null);

  // Student progress track state
  const [watchedVideos, setWatchedVideos] = useState<string[]>([]);

  const categories = ['Greetings', 'Daily Words', 'Grammar', 'Speaking Practice', 'Syllables'];

  const fetchVideos = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/content-videos`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setVideos(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !videoUrl) return;

    const payload = { title, description, videoUrl, category, courseId, lessonId, isPremium, status };
    const token = localStorage.getItem('token');
    const url = editingId 
      ? `${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/content-videos/${editingId}`
      : `${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/content-videos`;
    const method = editingId ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        resetForm();
        fetchVideos();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setVideoUrl('');
    setCategory('Greetings');
    setIsPremium(false);
    setStatus('Active');
    setCourseId('');
    setLessonId('');
    setEditingId(null);
    setShowFormModal(false);
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkText.trim()) return;

    // Parse pasted lines: Expecting "URL | Title | Description" or just "URL" per line
    const lines = bulkText.split('\n').filter(line => line.trim());
    const links = lines.map((line, idx) => {
      const parts = line.split('|');
      const url = parts[0]?.trim() || '';
      const title = parts[1]?.trim() || `Imported Video #${idx + 1}`;
      const description = parts[2]?.trim() || `Auto imported link from dashboard panel.`;
      return { url, title, description };
    }).filter(link => link.url);

    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/content-videos/import`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ links, category: bulkCategory })
      });
      if (res.ok) {
        setBulkText('');
        setShowImportModal(false);
        fetchVideos();
        toast.success('Bulk import completed successfully!');
      }
    } catch (err) {
      toast.error('Bulk import failed.');
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this content video?')) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/content-videos/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchVideos();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (video: ContentVideo) => {
    setEditingId(video._id);
    setTitle(video.title);
    setDescription(video.description);
    setVideoUrl(video.videoUrl);
    setCategory(video.category);
    setIsPremium(video.isPremium);
    setStatus(video.status);
    setCourseId(video.courseId || '');
    setLessonId(video.lessonId || '');
    setShowFormModal(true);
  };

  const trackWatched = (id: string) => {
    if (!watchedVideos.includes(id)) {
      setWatchedVideos([...watchedVideos, id]);
    }
  };

  const filteredVideos = videos.filter(video => {
    const matchesSearch = video.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          video.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlatform = selectedPlatform === 'All' || video.platform === selectedPlatform;
    const matchesCat = selectedCategory === 'All' || video.category === selectedCategory;
    return matchesSearch && matchesPlatform && matchesCat;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Quick Hindi Video & Reels Library</h2>
          <p className="text-xs text-slate-500 mt-0.5">Explore spoken Hindi dialogues, grammar drills, and social reels inside the app.</p>
        </div>
        {isManageable && (
          <div className="flex gap-2">
            <Button 
              onClick={() => setShowImportModal(true)} 
              variant="outline"
              className="text-xs py-2 px-3 h-auto gap-1.5"
            >
              <FileText className="h-4 w-4" /> Bulk Import
            </Button>
            <Button 
              onClick={() => {
                resetForm();
                setShowFormModal(true);
              }} 
              className="bg-blue-600 hover:bg-blue-700 text-xs py-2 px-3 h-auto gap-1.5"
            >
              <Plus className="h-4 w-4" /> Add Video Link
            </Button>
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search titles, descriptors..."
            className="w-full pl-10 pr-4 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500 transition-colors font-sans"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {['All', 'YouTube', 'Instagram'].map(plat => (
            <button
              key={plat}
              onClick={() => setSelectedPlatform(plat as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                selectedPlatform === plat 
                  ? 'bg-slate-800 text-white border-slate-800' 
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {plat}
            </button>
          ))}
        </div>
      </div>

      {/* Categories filter bar */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setSelectedCategory('All')}
          className={`px-3.5 py-2 rounded-full text-xs font-bold shrink-0 transition-colors border ${
            selectedCategory === 'All' ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat, i) => (
          <button
            key={i}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-full text-xs font-bold shrink-0 transition-colors border ${
              selectedCategory === cat ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid List */}
      {loading ? (
        <p className="text-xs text-slate-400 text-center py-12">Loading media channels library...</p>
      ) : filteredVideos.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-12 bg-white rounded-xl border border-slate-200">No content items found in library.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredVideos.map(video => {
            const cover = video.thumbnailUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=3540';
            const watched = watchedVideos.includes(video._id);

            return (
              <div key={video._id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative">
                <div>
                  <div className="relative group cursor-pointer" onClick={() => { setActiveVideo(video); trackWatched(video._id); }}>
                    <img src={cover} alt={video.title} className="h-44 w-full object-cover" />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-90 group-hover:opacity-100 transition-opacity">
                      <div className="h-10 w-10 bg-red-600 text-white rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <Play className="h-5 w-5 fill-white ml-0.5" />
                      </div>
                    </div>
                  </div>
                  <div className="p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-1.5">
                        <span className="bg-slate-100 text-slate-600 text-[9px] font-bold px-2 py-0.5 rounded">
                          {video.category}
                        </span>
                        {video.isPremium && (
                          <span className="bg-orange-50 text-orange-700 text-[9px] font-bold px-2 py-0.5 rounded border border-orange-200">Premium</span>
                        )}
                      </div>
                      {video.platform === 'YouTube' ? (
                        <Youtube className="h-4 w-4 text-red-500" />
                      ) : (
                        <Instagram className="h-4 w-4 text-pink-500" />
                      )}
                    </div>
                    <h4 className="font-bold text-xs text-slate-800 line-clamp-1">{video.title}</h4>
                    <p className="text-[11px] text-slate-500 line-clamp-2 font-sans leading-relaxed">{video.description}</p>
                  </div>
                </div>

                <div className="p-4 pt-0 border-t border-slate-50 mt-2 flex justify-between items-center">
                  <span className={`text-[9px] font-bold ${watched ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {watched ? 'Watched ✓' : 'Unwatched'}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button onClick={() => { setActiveVideo(video); trackWatched(video._id); }} variant="outline" className="text-[10px] h-7 px-2.5">
                      Play Video
                    </Button>
                    {isManageable && (
                      <div className="flex gap-1.5">
                        <button onClick={() => handleEdit(video)} className="p-1 text-slate-400 hover:text-blue-600 transition-colors">
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => handleDelete(video._id)} className="p-1 text-slate-400 hover:text-red-600 transition-colors">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Video Player Modal */}
      {activeVideo && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 overflow-hidden shadow-2xl relative flex flex-col">
            <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50">
              <div>
                <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                  {activeVideo.platform === 'YouTube' ? <Youtube className="h-4 w-4 text-red-500" /> : <Instagram className="h-4 w-4 text-pink-500" />}
                  {activeVideo.title}
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Category: {activeVideo.category}</p>
              </div>
              <button 
                onClick={() => setActiveVideo(null)}
                className="text-slate-400 hover:text-slate-600 h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <div className="aspect-video bg-black flex items-center justify-center relative">
              {activeVideo.platform === 'YouTube' ? (
                <iframe
                  width="100%"
                  height="100%"
                  src={`${activeVideo.embedUrl}?autoplay=1`}
                  title="YouTube Player"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full bg-slate-900 flex flex-col justify-center items-center p-6 space-y-4">
                  <Instagram className="h-10 w-10 text-pink-500 animate-pulse" />
                  <p className="text-xs text-white font-semibold text-center">Instagram Reels Sandbox Iframe Preview</p>
                  <div className="border border-slate-800 rounded-lg overflow-hidden w-64 h-80 bg-white">
                    <iframe
                      src={activeVideo.embedUrl}
                      width="100%"
                      height="100%"
                      frameBorder="0"
                      scrolling="no"
                      allowTransparency
                    />
                  </div>
                  <a 
                    href={activeVideo.videoUrl} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold py-2 px-4 rounded-lg flex items-center gap-1.5"
                  >
                    Open Original Instagram Reel <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>

            <div className="p-5 bg-slate-50 border-t border-slate-100 text-xs text-slate-600">
              <p className="font-semibold text-slate-700">Description:</p>
              <p className="mt-1 font-sans leading-relaxed">{activeVideo.description}</p>
            </div>
          </div>
        </div>
      )}

      {/* Editor Modal */}
      {showFormModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-800">{editingId ? 'Edit Library Video' : 'Add Content Video'}</h3>
              <button onClick={() => setShowFormModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-semibold">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Introduce yourself in Hindi"
                  className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Description</label>
                <textarea
                  required
                  rows={2}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Brief context..."
                  className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500 font-sans"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Video link (YouTube / Instagram Reel)</label>
                <input
                  type="text"
                  required
                  value={videoUrl}
                  onChange={e => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or https://instagram.com/reel/..."
                  className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Category</label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full border border-slate-200 rounded px-2 py-1.5 bg-white outline-none focus:border-blue-500"
                  >
                    {categories.map((c, i) => <option key={i} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Access Tier</label>
                  <select
                    value={isPremium ? 'Premium' : 'Free'}
                    onChange={e => setIsPremium(e.target.value === 'Premium')}
                    className="w-full border border-slate-200 rounded px-2 py-1.5 bg-white outline-none focus:border-blue-500"
                  >
                    <option value="Free">Free / Public</option>
                    <option value="Premium">Premium Students</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Course Map ID (Optional)</label>
                  <input
                    type="text"
                    value={courseId}
                    onChange={e => setCourseId(e.target.value)}
                    placeholder="Course mongo ID"
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Status</label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as any)}
                    className="w-full border border-slate-200 rounded px-2 py-1.5 bg-white outline-none focus:border-blue-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                <Button type="button" onClick={() => setShowFormModal(false)} variant="outline" className="text-xs h-8">Cancel</Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-xs py-2 h-8">Save Link</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 p-6 shadow-2xl space-y-4 font-sans text-xs">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-800">Bulk Import Video Links</h3>
              <button onClick={() => setShowImportModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-semibold">✕</button>
            </div>
            
            <div className="bg-blue-50 text-blue-900 p-3 rounded-lg border border-blue-100">
              <p className="font-bold text-[10px] uppercase tracking-wider">Instructions:</p>
              <p className="mt-1 text-[11px] leading-relaxed">
                Paste one link per line. Format: <br />
                <code className="bg-white px-1.5 py-0.5 rounded border">URL | Title | Description</code>
              </p>
            </div>

            <form onSubmit={handleBulkImport} className="space-y-3">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Import Category</label>
                <select
                  value={bulkCategory}
                  onChange={e => setBulkCategory(e.target.value)}
                  className="w-full border border-slate-200 rounded px-2 py-1.5 bg-white outline-none focus:border-blue-500"
                >
                  {categories.map((c, i) => <option key={i} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Paste Links</label>
                <textarea
                  rows={6}
                  required
                  value={bulkText}
                  onChange={e => setBulkText(e.target.value)}
                  placeholder={`https://www.youtube.com/watch?v=dQw4w9WgXcQ | Master Devanagari | Basics of Hindi writing\nhttps://www.instagram.com/reel/C8o7A2B1/ | Self Intro | Reels dialog practice`}
                  className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500 font-mono text-[10px]"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                <Button type="button" onClick={() => setShowImportModal(false)} variant="outline" className="text-xs h-8">Cancel</Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-xs py-2 h-8">Import Links</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
