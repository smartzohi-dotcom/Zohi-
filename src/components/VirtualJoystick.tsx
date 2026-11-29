import { useRef, useState } from 'react';

interface VirtualJoystickProps {
  onChange: (x: number, y: number) => void;
  label?: string;
}

const MAX_RADIUS = 38;

export function VirtualJoystick({ onChange, label }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / MAX_RADIUS, dy / MAX_RADIUS);
  };

  const reset = () => {
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div className="flex flex-col items-center gap-1 select-none touch-none">
      <div
        ref={baseRef}
        role="application"
        aria-label={label ?? 'Movement joystick'}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerIdRef.current = e.pointerId;
          setActive(true);
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current === e.pointerId) reset();
        }}
        onPointerCancel={(e) => {
          if (pointerIdRef.current === e.pointerId) reset();
        }}
        className={`relative flex h-28 w-28 items-center justify-center rounded-full border transition-colors ${
          active
            ? 'border-amber-400/75 bg-[#0C0E13]/92 shadow-[0_0_20px_rgba(251,191,36,0.22)]'
            : 'border-white/20 bg-[#0C0E13]/82'
        }`}
      >
        {/* Crosshair ring */}
        <div className="pointer-events-none absolute inset-4 rounded-full border border-white/10" />
        <div className="pointer-events-none h-2 w-2 rounded-full bg-white/15" />

        {/* Thumb knob */}
        <div
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
          className={`pointer-events-none absolute h-11 w-11 rounded-full border shadow-lg transition-transform duration-75 ${
            active
              ? 'border-amber-200 bg-amber-400'
              : 'border-white/30 bg-slate-700/95'
          }`}
        />
      </div>
      {label && (
        <span className="text-[10px] font-semibold tracking-wider text-slate-300 uppercase">
          {label}
        </span>
      )}
    </div>
  );
}
