import React from 'react';
import logoImg from '../assets/logo.jpg';

interface LogoProps {
  className?: string;
  /** Show only the circular logo image without text beside it */
  imageOnly?: boolean;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const Logo: React.FC<LogoProps> = ({
  className = '',
  imageOnly = false,
  size = 'md',
}) => {
  const sizeMap = {
    sm: { img: 'h-7 w-7', text1: 'text-sm', text2: 'text-[9px]' },
    md: { img: 'h-10 w-10', text1: 'text-base', text2: 'text-[10px]' },
    lg: { img: 'h-13 w-13', text1: 'text-lg', text2: 'text-xs' },
    xl: { img: 'h-16 w-16', text1: 'text-xl', text2: 'text-xs' },
  };
  const s = sizeMap[size];

  if (imageOnly) {
    return (
      <img
        src={logoImg}
        alt="Quick Hindi Learning"
        className={`rounded-full object-cover ${s.img} ${className}`}
      />
    );
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Circular logo badge */}
      <img
        src={logoImg}
        alt="Quick Hindi Learning logo"
        className={`rounded-full object-cover flex-shrink-0 ring-2 ring-orange-200 shadow-sm ${s.img}`}
      />
      {/* Brand text */}
      <div className="flex flex-col leading-tight">
        <span
          className={`font-extrabold tracking-tight bg-gradient-to-r from-orange-600 via-orange-500 to-green-700 bg-clip-text text-transparent ${s.text1}`}
          style={{ fontFamily: "'Segoe UI', system-ui, sans-serif" }}
        >
          Quick Hindi
        </span>
        <span
          className={`font-semibold text-slate-500 uppercase tracking-widest ${s.text2}`}
        >
          Learning Academy
        </span>
      </div>
    </div>
  );
};
