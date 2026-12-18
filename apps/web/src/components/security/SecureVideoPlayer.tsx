import React, { useEffect, useState } from 'react';
import YouTube from 'react-youtube';

interface SecureVideoPlayerProps {
  youtubeId: string;
  onReady?: (event: any) => void;
}

export const SecureVideoPlayer: React.FC<SecureVideoPlayerProps> = ({ youtubeId, onReady }) => {
  const [player, setPlayer] = useState<any>(null);

  const handleReady = (event: any) => {
    setPlayer(event.target);
    if (onReady) onReady(event);
  };

  useEffect(() => {
    // Automatically pause video when page loses focus
    const handleVisibilityChange = () => {
      if (document.hidden && player) {
        try {
          player.pauseVideo();
        } catch (e) {}
      }
    };

    const handleBlur = () => {
      if (player) {
        try {
          player.pauseVideo();
        } catch (e) {}
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, [player]);

  return (
    <div 
      className="relative w-full rounded-2xl overflow-hidden bg-black shadow-md"
      onContextMenu={e => e.preventDefault()}
    >
      <div 
        className="absolute inset-0 z-10 pointer-events-none" 
        style={{ boxShadow: 'inset 0 0 50px rgba(0,0,0,0.5)' }} 
      />
      <YouTube
        videoId={youtubeId}
        opts={{ 
          width: '100%', 
          height: '100%', 
          playerVars: { 
            autoplay: 0, 
            modestbranding: 1, 
            rel: 0, 
            disablekb: 1, // Disable keyboard controls
            fs: 0 // Disable fullscreen
          } 
        }}
        className="w-full h-full aspect-video [&>iframe]:w-full [&>iframe]:h-full"
        onReady={handleReady}
      />
      {/* 
        NOTE: In a real production backend, this component would be updated to use 
        short-lived signed URLs (HLS/DASH) rather than a public YouTube embed to 
        satisfy the strict DRM and hotlinking requirements.
      */}
    </div>
  );
};
