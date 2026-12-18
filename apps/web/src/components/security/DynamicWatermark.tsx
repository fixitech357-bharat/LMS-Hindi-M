import React, { useEffect, useState } from 'react';

interface DynamicWatermarkProps {
  user: any;
}

export const DynamicWatermark: React.FC<DynamicWatermarkProps> = ({ user }) => {
  const [timestamp, setTimestamp] = useState(new Date().toISOString());

  // Update timestamp every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setTimestamp(new Date().toISOString());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  if (!user) return null;

  const userName = user.name || 'Unknown User';
  const userId = user.id || 'UID-UNKNOWN';
  const contact = user.email || user.phone || 'no-contact';
  const text = `${userName} • ${contact} • ${userId} • ${timestamp} • Confidential - Unauthorized Sharing Prohibited`;

  // Create an SVG data URI for the background image
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="300">
      <style>
        .text {
          font-family: system-ui, -apple-system, sans-serif;
          font-size: 14px;
          font-weight: 600;
          fill: rgba(150, 150, 150, 0.15);
        }
      </style>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" transform="rotate(-30, 300, 150)" class="text">
        ${text}
      </text>
    </svg>
  `;
  
  // Base64 encode the SVG to avoid escaping issues
  const encodedSvg = btoa(unescape(encodeURIComponent(svg)));
  const backgroundUrl = `url("data:image/svg+xml;base64,${encodedSvg}")`;

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: 'none',
        zIndex: 99999, // Extremely high z-index to stay on top of everything
        backgroundImage: backgroundUrl,
        backgroundRepeat: 'repeat',
        mixBlendMode: 'multiply' // Helps it blend naturally without washing out colors too much
      }}
      aria-hidden="true"
    />
  );
};
