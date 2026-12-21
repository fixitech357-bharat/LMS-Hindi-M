import React, { useEffect } from 'react';
import { securityAudit } from '../../lib/SecurityAuditService';
import toast from 'react-hot-toast';

interface CaptureProtectionServiceProps {
  children: React.ReactNode;
  user: any;
}

export const CaptureProtectionService: React.FC<CaptureProtectionServiceProps> = ({ children, user }) => {
  useEffect(() => {
    // 1. Print guard: block printing protected screens.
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
        -moz-user-select: none;
        -ms-user-select: none;
        user-select: none;
      }
    `;
    document.head.appendChild(style);

    // 2. Keyboard shortcut guard. The screen is not hidden when focus changes,
    // so normal use (clicking outside, switching tabs, screenshots) is not blocked.
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        toast.error('This action is disabled for protected content.');
        securityAudit.logEvent('KEYBOARD_SHORTCUT_ATTEMPT', user);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        toast.error('This action is disabled for protected content.');
        securityAudit.logEvent('PRINT_ATTEMPT', user);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        toast.error('This action is disabled for protected content.');
        securityAudit.logEvent('DOWNLOAD_ATTEMPT', user);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        toast.error('This action is disabled for protected content.');
        securityAudit.logEvent('KEYBOARD_SHORTCUT_ATTEMPT', user);
      }
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'i') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c')
      ) {
        toast.error('Developer tools are restricted on protected content.');
        securityAudit.logEvent('KEYBOARD_SHORTCUT_ATTEMPT', user);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        navigator.clipboard?.writeText('').catch(() => {});
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    // 3. Copy, selection, drag and context menu guard.
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;
      e.preventDefault();
      toast.error('Right-click is disabled for protected content.');
      securityAudit.logEvent('CONTEXT_MENU_ATTEMPT', user);
    };

    const handleCopy = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;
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
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('dragstart', handleDragStart);
    };
  }, [user]);

  return <div className="no-select">{children}</div>;
};
