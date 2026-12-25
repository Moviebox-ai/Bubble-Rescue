import { PowerUpType } from '../game/types';

export function PowerUpIcon({ type, className = 'w-7 h-7' }: { type: PowerUpType; className?: string }) {
  switch (type) {
    case 'rainbow':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="13" fill="#FFF" stroke="#3B2A1C" strokeWidth="2" />
          <path d="M16 16 L16 4 A12 12 0 0 1 26.4 10 Z" fill="#FF4D5A" />
          <path d="M16 16 L26.4 10 A12 12 0 0 1 26.4 22 Z" fill="#FFCA1A" />
          <path d="M16 16 L26.4 22 A12 12 0 0 1 16 28 Z" fill="#26CE67" />
          <path d="M16 16 L16 28 A12 12 0 0 1 5.6 22 Z" fill="#249EFF" />
          <path d="M16 16 L5.6 22 A12 12 0 0 1 5.6 10 Z" fill="#9D5BFF" />
          <path d="M16 16 L5.6 10 A12 12 0 0 1 16 4 Z" fill="#FF841F" />
          <circle cx="16" cy="16" r="5" fill="#FFFFFF" />
        </svg>
      );
    case 'bomb':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M19 8 Q22 4 26 5" stroke="#8C592C" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <circle cx="26" cy="5.5" r="3" fill="#FF981F" />
          <circle cx="15" cy="18" r="11" fill="#323C4E" stroke="#181F2C" strokeWidth="2" />
          <ellipse cx="11.5" cy="13.5" rx="3.4" ry="2" transform="rotate(-35 11.5 13.5)" fill="#7A89A2" />
          <circle cx="15" cy="18.5" r="3.4" fill="#FFDF59" />
        </svg>
      );
    case 'lightning':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="13" fill="#249EFF" stroke="#0B478C" strokeWidth="2" />
          <polygon points="18,6 10,17 16,17 13,26 23,14 17,14" fill="#FFF38A" stroke="#0B478C" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'fire':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="13" fill="#E33E24" stroke="#7A180C" strokeWidth="2" />
          <path d="M16 6 C21 12 24 16 21 22 C18 26 12 26 10 21 C8 16 12 12 16 6 Z" fill="#FFB32E" />
          <path d="M16 12 C19 16 20 19 18 22 C16 24 13 24 12.5 21 C12 18 14 15 16 12 Z" fill="#FFF5A8" />
        </svg>
      );
    case 'extra_moves':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="13" fill="#22B862" stroke="#0F6B35" strokeWidth="2" />
          <text x="16" y="21" textAnchor="middle" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="14" fill="#FFFFFF">
            +5
          </text>
        </svg>
      );
    case 'aim_booster':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="13" fill="#9B5BFF" stroke="#4D1E96" strokeWidth="2" />
          <circle cx="16" cy="16" r="6.5" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeDasharray="3 2" />
          <path d="M16 6 V11 M16 21 V26 M6 16 H11 M21 16 H26" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="16" cy="16" r="2" fill="#FFE86B" />
        </svg>
      );
  }
}
