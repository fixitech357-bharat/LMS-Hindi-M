export type SecurityEventType = 
  | 'PRINT_ATTEMPT'
  | 'COPY_ATTEMPT'
  | 'DOWNLOAD_ATTEMPT'
  | 'SCREEN_SHARE_DETECTED'
  | 'PAGE_HIDDEN_DURING_PLAYBACK'
  | 'PICTURE_IN_PICTURE_ATTEMPT'
  | 'MULTIPLE_DEVICE_PLAYBACK'
  | 'INVALID_CONTENT_TOKEN'
  | 'EXPIRED_CONTENT_TOKEN'
  | 'KEYBOARD_SHORTCUT_ATTEMPT'
  | 'CONTEXT_MENU_ATTEMPT';

export interface SecurityEvent {
  id: string;
  userId: string;
  userName: string;
  sessionId: string;
  deviceInfo: string;
  ipAddress: string;
  eventType: SecurityEventType;
  timestamp: string;
  attemptCount: number;
  url: string;
}

class SecurityAuditService {
  private eventsKey = 'security_audit_events';

  private getEvents(): SecurityEvent[] {
    try {
      const stored = localStorage.getItem(this.eventsKey);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  private saveEvents(events: SecurityEvent[]) {
    try {
      localStorage.setItem(this.eventsKey, JSON.stringify(events));
    } catch (e) {
      console.error('Failed to save security events', e);
    }
  }

  logEvent(eventType: SecurityEventType, user: any) {
    if (!user) return; // Don't log if not authenticated

    const events = this.getEvents();
    
    // Rate limit / group by event type and user within last 5 minutes
    const fiveMinsAgo = Date.now() - 5 * 60 * 1000;
    const recentEventIndex = events.findIndex(
      e => e.userId === user.id && e.eventType === eventType && new Date(e.timestamp).getTime() > fiveMinsAgo
    );

    if (recentEventIndex >= 0) {
      // Increment attempt count
      events[recentEventIndex].attemptCount += 1;
      events[recentEventIndex].timestamp = new Date().toISOString();
    } else {
      // Create new event
      const newEvent: SecurityEvent = {
        id: Math.random().toString(36).substr(2, 9),
        userId: user.id || 'unknown',
        userName: user.name || 'Unknown User',
        sessionId: sessionStorage.getItem('sessionId') || Math.random().toString(36).substr(2, 9),
        deviceInfo: navigator.userAgent,
        ipAddress: '192.168.1.mock', // Mock IP since frontend can't reliably get real IP
        eventType,
        timestamp: new Date().toISOString(),
        attemptCount: 1,
        url: window.location.href
      };
      events.unshift(newEvent); // Add to beginning
    }

    // Keep only last 500 events to prevent localStorage overflow
    if (events.length > 500) {
      events.length = 500;
    }

    this.saveEvents(events);
    console.warn(`[SECURITY AUDIT] Logged event: ${eventType} for user ${user.name}`);
  }

  getRecentEvents(): SecurityEvent[] {
    return this.getEvents();
  }

  clearEvents() {
    localStorage.removeItem(this.eventsKey);
  }
}

export const securityAudit = new SecurityAuditService();
