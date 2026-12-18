import React, { useEffect, useRef, useState } from 'react';
import { Button } from './ui/button';
import { ExternalLink, Video } from 'lucide-react';

interface JitsiMeetingProps {
  roomName: string;
  displayName: string;
  onLeave?: () => void;
}

export const JitsiMeeting: React.FC<JitsiMeetingProps> = ({ roomName, displayName, onLeave }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [scriptError, setScriptError] = useState(false);
  const apiRef = useRef<any>(null);

  useEffect(() => {
    // Check if script is already loaded
    if (window.hasOwnProperty('JitsiMeetExternalAPI')) {
      initJitsi();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://meet.jit.si/external_api.js';
    script.async = true;
    script.onload = () => {
      initJitsi();
    };
    script.onerror = () => {
      setLoading(false);
      setScriptError(true);
    };
    document.body.appendChild(script);

    return () => {
      if (apiRef.current) {
        apiRef.current.dispose();
      }
    };
  }, [roomName]);

  const initJitsi = () => {
    if (!containerRef.current) return;
    setLoading(false);

    try {
      const domain = 'meet.jit.si';
      const options = {
        roomName: roomName,
        width: '100%',
        height: '100%',
        parentNode: containerRef.current,
        userInfo: {
          displayName: displayName
        },
        interfaceConfigOverwrite: {
          TOOLBAR_BUTTONS: [
            'microphone', 'camera', 'closedcaptions', 'desktop', 'embedmeeting', 'fullscreen',
            'fodeviceselection', 'hangup', 'profile', 'chat', 'recording',
            'livestreaming', 'etherpad', 'sharedvideo', 'settings', 'raisehand',
            'videoquality', 'filmstrip', 'invite', 'feedback', 'stats', 'shortcuts',
            'tileview', 'videobackgroundblur', 'download', 'help', 'mute-everyone',
            'security'
          ],
        }
      };

      // @ts-ignore
      apiRef.current = new window.JitsiMeetExternalAPI(domain, options);
      
      apiRef.current.addEventListener('readyToClose', () => {
        if (onLeave) onLeave();
      });
    } catch (e) {
      console.error('Error initializing Jitsi Meet:', e);
      setScriptError(true);
    }
  };

  const meetingUrl = `https://meet.jit.si/${roomName}`;

  return (
    <div className="flex flex-col h-full bg-slate-900 rounded-xl overflow-hidden border border-slate-700 shadow-xl relative min-h-[450px]">
      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-white z-10">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mb-2"></div>
          <p className="text-sm text-slate-400">Connecting to Jitsi Meet Room...</p>
        </div>
      )}

      {scriptError ? (
        <div className="flex flex-col items-center justify-center p-8 text-center text-white h-full bg-slate-900">
          <Video className="h-12 w-12 text-red-500 mb-4" />
          <h3 className="font-semibold text-lg">Jitsi Sandbox Loading Bypassed</h3>
          <p className="text-sm text-slate-400 max-w-md mt-2 mb-6">
            We could not load Jitsi embedded script inside this container. You can join the room directly via link:
          </p>
          <a href={meetingUrl} target="_blank" rel="noreferrer">
            <Button className="gap-2 bg-orange-600 hover:bg-orange-700">
              Join Meeting Link <ExternalLink className="h-4 w-4" />
            </Button>
          </a>
        </div>
      ) : (
        <div className="flex-1 w-full h-full relative" ref={containerRef} />
      )}
    </div>
  );
};
