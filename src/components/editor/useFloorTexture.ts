import { useMemo } from 'react';
import * as THREE from 'three';
import type { RoomConfig } from '../../types';

export function useFloorTexture(floorType: RoomConfig['floorType'], floorColor: string) {
  return useMemo(() => {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = floorColor;
    ctx.fillRect(0, 0, size, size);

    if (floorType === 'oak' || floorType === 'lightOak' || floorType === 'walnut') {
      const plankH = 64;
      for (let y = 0; y < size; y += plankH) {
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, y, size, 2);
        // plank seams
        const offset = (y / plankH) % 2 === 0 ? 0 : 128;
        for (let x = offset; x < size; x += 256) {
          ctx.fillStyle = 'rgba(0,0,0,0.08)';
          ctx.fillRect(x, y, 2, plankH);
        }
        // grain
        for (let i = 0; i < 18; i++) {
          ctx.strokeStyle = 'rgba(60,35,15,0.07)';
          ctx.lineWidth = 1 + Math.random() * 2;
          ctx.beginPath();
          const gx = Math.random() * size;
          ctx.moveTo(gx, y);
          ctx.bezierCurveTo(gx + 20, y + 20, gx - 20, y + 44, gx + 10, y + plankH);
          ctx.stroke();
        }
      }
    } else if (floorType === 'tile') {
      const t = 128;
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 4;
      for (let i = 0; i <= size; i += t) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
      }
      // subtle speckle
      for (let i = 0; i < 1200; i++) {
        ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.03})`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
      }
    } else if (floorType === 'marble') {
      for (let i = 0; i < 8; i++) {
        ctx.strokeStyle = `rgba(120,120,120,${0.05 + Math.random() * 0.06})`;
        ctx.lineWidth = 1 + Math.random() * 3;
        ctx.beginPath();
        let x = Math.random() * size, y = Math.random() * size;
        ctx.moveTo(x, y);
        for (let j = 0; j < 5; j++) { x += (Math.random() - 0.5) * 160; y += (Math.random() - 0.5) * 160; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    } else if (floorType === 'carpet') {
      for (let i = 0; i < 6000; i++) {
        const v = Math.random() * 255;
        ctx.fillStyle = `rgba(${v},${v},${v},0.04)`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
      }
    } else if (floorType === 'concrete') {
      for (let i = 0; i < 3000; i++) {
        ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 3, 2 + Math.random() * 3);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.06)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(Math.random() * size, Math.random() * size);
        ctx.lineTo(Math.random() * size, Math.random() * size);
        ctx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }, [floorType, floorColor]);
}

