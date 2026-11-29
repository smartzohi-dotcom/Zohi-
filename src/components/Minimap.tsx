import { useEffect, useRef } from 'react';
import { MinimapData } from '../game/types';

interface MinimapProps {
  data: MinimapData | null;
}

export function Minimap({ data }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const scale = size / data.worldSize;

    ctx.clearRect(0, 0, size, size);

    // Dark asphalt base
    ctx.fillStyle = '#11141B';
    ctx.fillRect(0, 0, size, size);

    // City building blocks
    ctx.fillStyle = '#252B36';
    for (const b of data.buildings) {
      ctx.fillRect(b.x * scale, b.y * scale, Math.max(1.5, b.w * scale), Math.max(1.5, b.h * scale));
    }

    // Repair & Bribe pickups
    for (const pk of data.pickups) {
      ctx.fillStyle = pk.kind === 'bribe' ? '#F59E0B' : '#10B981';
      ctx.fillRect(pk.x * scale - 1.5, pk.y * scale - 1.5, 3, 3);
    }

    // Shops (cyan squares)
    for (const s of data.shops) {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(s.x * scale - 3, s.y * scale - 3, 6, 6);
    }

    // Mina Mission Hub (emerald M marker)
    if (data.missionMarker) {
      const mx = data.missionMarker.x * scale;
      const my = data.missionMarker.y * scale;
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ECFDF5';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Next Area Hub (Harbor East diamond)
    if (data.nextAreaMarker) {
      const nx = data.nextAreaMarker.x * scale;
      const ny = data.nextAreaMarker.y * scale;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(nx, ny - 5);
      ctx.lineTo(nx + 5, ny);
      ctx.lineTo(nx, ny + 5);
      ctx.lineTo(nx - 5, ny);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#F0F9FF';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Active checkpoint
    if (data.checkpoint) {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(data.checkpoint.x * scale, data.checkpoint.y * scale, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FEF3C7';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // On-foot villain NPC blips
    for (const v of data.villains) {
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(v.x * scale - 2, v.y * scale - 2, 4, 4);
    }

    // Don Vinnie on-foot boss blip
    if (data.bossTarget) {
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(data.bossTarget.x * scale, data.bossTarget.y * scale, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Police blips (alternating siren flash)
    const flash = Math.floor(performance.now() / 180) % 2 === 0;
    for (const cop of data.cops) {
      ctx.fillStyle = flash ? '#EF4444' : '#3B82F6';
      ctx.beginPath();
      ctx.arc(cop.x * scale, cop.y * scale, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player arrow
    ctx.save();
    ctx.translate(data.playerX * scale, data.playerY * scale);
    ctx.rotate(data.playerAngle);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -3.8);
    ctx.lineTo(-2.5, 0);
    ctx.lineTo(-4, 3.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [data]);

  return (
    <div className="pointer-events-none select-none rounded-md border border-white/15 bg-[#0C0E13]/90 p-1.5 shadow-lg">
      <canvas ref={canvasRef} width={140} height={140} className="block rounded-sm" />
      <div className="mt-1 flex items-center justify-between px-0.5 text-[10px] font-medium tracking-wide text-slate-400">
        <span className="text-sky-400">■ SHOP</span>
        <span className="text-emerald-400">● ALLY</span>
        <span className="text-cyan-300">◆ NEXT</span>
        <span className="text-amber-400">● GOAL</span>
      </div>
    </div>
  );
}
