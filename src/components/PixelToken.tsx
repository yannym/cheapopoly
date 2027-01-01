import React from 'react';

interface Props {
  tokenId: string;
  color: string;
  className?: string;
}

// Crisp 16x16 grid 32-bit pixel-art SVG sprites for every classic token
export const PixelToken: React.FC<Props> = ({ tokenId, color, className = 'w-4 h-4 sm:w-5 sm:h-5' }) => {
  const stroke = '#0b141a';
  switch (tokenId) {
    case 'car':
      return (
        <svg viewBox="0 0 16 16" className={`pixelated ${className}`} shapeRendering="crispEdges">
          <rect x="4" y="4" width="7" height="4" fill={color} stroke={stroke} strokeWidth="0.8" />
          <rect x="5" y="5" width="2" height="2" fill="#bae6fd" />
          <rect x="8" y="5" width="2" height="2" fill="#bae6fd" />
          <rect x="1" y="7" width="14" height="4" fill={color} stroke={stroke} strokeWidth="0.8" />
          <rect x="13" y="8" width="2" height="1.5" fill="#fef08a" />
          <rect x="3" y="10" width="3" height="3" fill="#1e293b" stroke={stroke} strokeWidth="0.6" />
          <rect x="10" y="10" width="3" height="3" fill="#1e293b" stroke={stroke} strokeWidth="0.6" />
          <rect x="4" y="11" width="1" height="1" fill="#cbd5e1" />
          <rect x="11" y="11" width="1" height="1" fill="#cbd5e1" />
        </svg>
      );
    case 'hat':
      return (
        <svg viewBox="0 0 16 16" className={`pixelated ${className}`} shapeRendering="crispEdges">
          <rect x="4" y="2" width="8" height="8" fill="#1e293b" stroke={stroke} strokeWidth="0.8" />
          <rect x="5" y="3" width="2" height="5" fill="#475569" />
          <rect x="4" y="8" width="8" height="2" fill={color} />
          <rect x="1" y="10" width="14" height="2.5" fill="#0f172a" stroke={stroke} strokeWidth="0.8" />
          <rect x="2" y="10.5" width="4" height="0.8" fill="#64748b" />
        </svg>
      );
    case 'ship':
      return (
        <svg viewBox="0 0 16 16" className={`pixelated ${className}`} shapeRendering="crispEdges">
          <rect x="7" y="2" width="2" height="5" fill="#e2e8f0" stroke={stroke} strokeWidth="0.6" />
          <rect x="5" y="5" width="6" height="3" fill="#94a3b8" stroke={stroke} strokeWidth="0.6" />
          <rect x="1" y="8" width="14" height="4" fill={color} stroke={stroke} strokeWidth="0.8" />
          <rect x="2" y="11" width="12" height="2" fill="#0f172a" />
          <rect x="5" y="6" width="1.5" height="1" fill="#fef08a" />
          <rect x="9" y="6" width="1.5" height="1" fill="#fef08a" />
        </svg>
      );
    case 'dog':
      return (
        <svg viewBox="0 0 16 16" className={`pixelated ${className}`} shapeRendering="crispEdges">
          <rect x="9" y="3" width="2" height="2" fill={color} stroke={stroke} strokeWidth="0.6" />
          <rect x="9" y="4" width="5" height="4" fill={color} stroke={stroke} strokeWidth="0.8" />
          <rect x="12" y="5" width="1" height="1" fill="#0f172a" />
          <rect x="3" y="7" width="8" height="4" fill={color} stroke={stroke} strokeWidth="0.8" />
          <rect x="2" y="5" width="2" height="3" fill={color} stroke={stroke} strokeWidth="0.6" />
          <rect x="3" y="11" width="2" height="3" fill={color} stroke={stroke} strokeWidth="0.6" />
          <rect x="9" y="11" width="2" height="3" fill={color} stroke={stroke} strokeWidth="0.6" />
        </svg>
      );
    case 'boot':
      return (
        <svg viewBox="0 0 16 16" className={`pixelated ${className}`} shapeRendering="crispEdges">
          <rect x="4" y="2" width="5" height="8" fill={color} stroke={stroke} strokeWidth="0.8" />
          <rect x="4" y="8" width="9" height="4" fill={color} stroke={stroke} strokeWidth="0.8" />
          <rect x="3" y="12" width="10" height="2" fill="#451a03" stroke={stroke} strokeWidth="0.6" />
          <rect x="5" y="3" width="1.5" height="5" fill="#fef3c7" opacity="0.5" />
        </svg>
      );
    case 'thimble':
      return (
        <svg viewBox="0 0 16 16" className={`pixelated ${className}`} shapeRendering="crispEdges">
          <rect x="4" y="3" width="8" height="9" fill="#cbd5e1" stroke={stroke} strokeWidth="0.8" />
          <rect x="3" y="11" width="10" height="2.5" fill={color} stroke={stroke} strokeWidth="0.7" />
          <rect x="5" y="5" width="1.5" height="1.5" fill="#64748b" />
          <rect x="8" y="5" width="1.5" height="1.5" fill="#64748b" />
          <rect x="6.5" y="8" width="1.5" height="1.5" fill="#64748b" />
          <rect x="9.5" y="8" width="1.5" height="1.5" fill="#64748b" />
        </svg>
      );
    case 'cart':
      return (
        <svg viewBox="0 0 16 16" className={`pixelated ${className}`} shapeRendering="crispEdges">
          <rect x="2" y="4" width="3" height="2" fill="#94a3b8" stroke={stroke} strokeWidth="0.6" />
          <rect x="4" y="5" width="9" height="5" fill={color} stroke={stroke} strokeWidth="0.8" />
          <rect x="5" y="10" width="2" height="3" fill="#475569" />
          <rect x="10" y="10" width="3" height="3" fill="#1e293b" stroke={stroke} strokeWidth="0.6" />
          <rect x="11" y="11" width="1" height="1" fill="#fde047" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 16 16" className={`pixelated ${className}`} shapeRendering="crispEdges">
          <rect x="3" y="2" width="2" height="2" fill={color} stroke={stroke} strokeWidth="0.6" />
          <rect x="9" y="2" width="2" height="2" fill={color} stroke={stroke} strokeWidth="0.6" />
          <rect x="3" y="4" width="8" height="5" fill={color} stroke={stroke} strokeWidth="0.8" />
          <rect x="4.5" y="5.5" width="1.5" height="1.5" fill="#fef08a" />
          <rect x="8" y="5.5" width="1.5" height="1.5" fill="#fef08a" />
          <rect x="4" y="9" width="7" height="4" fill={color} stroke={stroke} strokeWidth="0.8" />
          <rect x="11" y="7" width="3" height="2" fill={color} stroke={stroke} strokeWidth="0.6" />
        </svg>
      );
  }
};
