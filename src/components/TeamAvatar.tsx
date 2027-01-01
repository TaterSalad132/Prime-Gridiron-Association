import { useState } from 'react';
import {
  isDarkBackdropAvatarUrl,
  isGreenJacketAvatarUrl,
  resolveCustomManagerAvatarForHistory,
} from '../data/managers';
import type { SeasonHistoryRow } from '../types';

interface TeamAvatarProps {
  name: string;
  avatarUrl?: string | null;
  historyRows?: SeasonHistoryRow[];
  size?: 'sm' | 'md' | 'lg';
  accent?: 'gold' | 'emerald' | 'default';
}

const SIZE_CLASSES: Record<NonNullable<TeamAvatarProps['size']>, string> = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

const ACCENT_CLASSES: Record<NonNullable<TeamAvatarProps['accent']>, string> = {
  gold: 'bg-[#D4A843]/15 text-[#EBC96E] border-[#D4A843]/30',
  emerald: 'bg-[#10B981]/15 text-[#34D399] border-[#10B981]/30',
  default: 'bg-[#17402E] text-[#CBD5E1] border-white/10',
};

function getInitials(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9\s]/g, ' ').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function TeamAvatar({
  name,
  avatarUrl,
  historyRows,
  size = 'md',
  accent = 'default',
}: TeamAvatarProps) {
  const [failed, setFailed] = useState(false);

  const safeUrl =
    resolveCustomManagerAvatarForHistory(historyRows, name) ??
    (avatarUrl && !avatarUrl.includes('sleepercdn.com') ? avatarUrl : null);

  if (safeUrl && !failed) {
    const isGreenJacket = isGreenJacketAvatarUrl(safeUrl);
    const isDarkBackdrop = isDarkBackdropAvatarUrl(safeUrl);
    return (
      <img
        src={safeUrl}
        alt={`${name} avatar`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-lg border shrink-0 ${
          isGreenJacket ? 'border-[#E8C15A]/55' : 'border-[#D4A843]/25'
        } ${
          isDarkBackdrop
            ? 'bg-[#05091E] object-cover object-top'
            : 'bg-[#ECE2C8] object-contain p-0.5'
        }`}
      />
    );
  }

  return (
    <div
      aria-label={`${name} monogram`}
      className={`${SIZE_CLASSES[size]} ${ACCENT_CLASSES[accent]} rounded-lg border font-display font-bold tracking-wide flex items-center justify-center shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
}
