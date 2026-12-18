import React, { useEffect, useState } from 'react';
import { securityAudit } from '../../lib/SecurityAuditService';
import toast from 'react-hot-toast';
import { AlertTriangle } from 'lucide-react';

interface CaptureProtectionServiceProps {
  children: React.ReactNode;
  user: any;
}

export const CaptureProtectionService: React.FC<CaptureProtectionServiceProps> = ({ children, user }) => {
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    // 1. Print CSS injection
    const style = document.createElement('style');
    style.innerHTML = `
      @media print {
        body * {
          visibility: hidden !important;
          display: none !important;
        }
        body::after {
          content: 'Printing is disabled for this protected content.';
          visibility: visible !important;
          display: block !important;
          font-family: sans-serif;
          font-size: 24px;
          text-align: center;
          margin-top: 50px;
        }
      }
      .no-select {
        -webkit-touch-callout: none;
        -webkit-user-select: none;
        -khtml-user-select: none;
        -moz-user-select: none;
        -ms-user-select: none;
        user-select: none;
      }
    `;
    document.head.appendChild(style);

    // 2. Visibility and Blur listeners (Capture detection)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsHidden(true);
        securityAudit.logEvent('PAGE_HIDDEN_DURING_PLAYBACK', user);
      } else {
        setIsHidden(false);
      }
    };

    const handleBlur = () => {
      setIsHidden(true);
    };

    const handleFocus = () => {
      setIsHidden(false);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    // 3. Keyboard Shortcut Deterrence
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      
      // Print Screen
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        toast.error('This action is disabled for protected content.');
        securityAudit.logEvent('KEYBOARD_SHORTCUT_ATTEMPT', user);
      }
      
      // Ctrl+P / Cmd+P
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        toast.error('This action is disabled for protected content.');
        securityAudit.logEvent('PRINT_ATTEMPT', user);
      }

      // Ctrl+S / Cmd+S
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        toast.error('This action is disabled for protected content.');
        securityAudit.logEvent('DOWNLOAD_ATTEMPT', user);
      }

      // Ctrl+U (View Source)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        toast.error('This action is disabled for protected content.');
        securityAudit.logEvent('KEYBOARD_SHORTCUT_ATTEMPT', user);
      }

      // Ctrl+Shift+I / F12 (Dev Tools)
      if (
        e.key === 'F12' || 
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'i') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c')
      ) {
        // We can't actually block F12 from opening dev tools in most browsers, 
        // but we can log it and deter them.
        toast.error('Developer tools are restricted on protected content.');
        securityAudit.logEvent('KEYBOARD_SHORTCUT_ATTEMPT', user);
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    // 4. Copy, Selection, Drag, Context Menu
    const handleContextMenu = (e: MouseEvent) => {
      // Allow context menu in inputs and textareas
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
      
      e.preventDefault();
      toast.error('Right-click is disabled for protected content.');
      securityAudit.logEvent('CONTEXT_MENU_ATTEMPT', user);
    };

    const handleCopy = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
      
      e.preventDefault();
      toast.error('Copying is disabled for protected content.');
      securityAudit.logEvent('COPY_ATTEMPT', user);
    };

    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('dragstart', handleDragStart);

    return () => {
      document.head.removeChild(style);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('dragstart', handleDragStart);
    };
  }, [user]);

  return (
    <>
      <div className="no-select" style={{ filter: isHidden ? 'blur(15px)' : 'none', transition: 'filter 0.2s ease', height: '100%' }}>
        {children}
      </div>

      {isHidden && (
        <div style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          color: 'white',
          zIndex: 999999,
          padding: '20px',
          textAlign: 'center'
        }}>
          <AlertTriangle size={64} className="text-orange-500 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Protected Content Hidden</h2>
          <p className="max-w-md text-slate-200">
            Protected content has been hidden for security reasons because the window lost focus.
            <br/><br/>
            Please click anywhere to restore the content.
          </p>
        </div>
      )}
    </>
  );
};
