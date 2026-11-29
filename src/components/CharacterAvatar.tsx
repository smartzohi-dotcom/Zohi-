import { useState } from 'react';

interface CharacterAvatarProps {
  src: string;
  alt: string;
  initials: string;
  sizeClass?: string;
}

export function CharacterAvatar({
  src,
  alt,
  initials,
  sizeClass = 'h-14 w-14',
}: CharacterAvatarProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-md border border-white/15 bg-gradient-to-br from-slate-800 to-slate-950 ${sizeClass}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-display text-lg font-extrabold text-amber-400">
          {initials}
        </div>
      )}
    </div>
  );
}
