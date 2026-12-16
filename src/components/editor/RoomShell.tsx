import { useMemo } from 'react';
import * as THREE from 'three';
import { useFloorTexture } from './useFloorTexture';
import type { RoomConfig } from '../../types';

export default function RoomShell({ room, showGrid, showWalls = true }: { room: RoomConfig; showGrid: boolean; showWalls?: boolean }) {
  const floorTex = useFloorTexture(room.floorType, room.floorColor);

  const floorMat = useMemo(() => new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85, metalness: 0.05 }), [floorTex]);
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ color: room.wallColor, roughness: 0.9, metalness: 0.02, side: THREE.FrontSide }), [room.wallColor]);
  const ceilMat = useMemo(() => new THREE.MeshStandardMaterial({ color: room.ceilingColor, roughness: 0.95 }), [room.ceilingColor]);

  const w = room.width;
  const l = room.length;
  const h = room.height;
  const t = 0.08; // wall thickness

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[w, l]} />
        <primitive object={floorMat} attach="material" />
      </mesh>

      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h, 0]}>
        <planeGeometry args={[w, l]} />
        <primitive object={ceilMat} attach="material" />
      </mesh>

      {showWalls && (
        <group>
          <mesh position={[0, h / 2, -l / 2 - t / 2]} receiveShadow castShadow>
            <boxGeometry args={[w + t * 2, h, t]} />
            <primitive object={wallMat} attach="material" />
          </mesh>
          <mesh position={[0, h / 2, l / 2 + t / 2]} receiveShadow castShadow>
            <boxGeometry args={[w + t * 2, h, t]} />
            <primitive object={wallMat} attach="material" />
          </mesh>
          <mesh position={[-w / 2 - t / 2, h / 2, 0]} receiveShadow castShadow>
            <boxGeometry args={[t, h, l]} />
            <primitive object={wallMat} attach="material" />
          </mesh>
          <mesh position={[w / 2 + t / 2, h / 2, 0]} receiveShadow castShadow>
            <boxGeometry args={[t, h, l]} />
            <primitive object={wallMat} attach="material" />
          </mesh>
        </group>
      )}

      <Baseboards w={w} l={l} visible={showWalls} />
      {showGrid && <gridHelper args={[Math.max(w, l) + 2, Math.max(10, Math.round(Math.max(w, l) * 2)), '#6a7078', '#3a3f45']} position={[0, 0.01, 0]} />}

      {/* Dimension labels as simple 3D lines */}
      <DimensionLines w={w} l={l} h={h} />
    </group>
  );
}

function DimensionLines({ w, l, h }: { w: number; l: number; h: number }) {
  const mat = useMemo(() => new THREE.LineBasicMaterial({ color: '#c2a46d', transparent: true, opacity: 0.6 }), []);
  const pointsW = useMemo(() => [new THREE.Vector3(-w/2, 0.02, l/2 + 0.25), new THREE.Vector3(w/2, 0.02, l/2 + 0.25)], [w,l]);
  const pointsL = useMemo(() => [new THREE.Vector3(w/2 + 0.25, 0.02, -l/2), new THREE.Vector3(w/2 + 0.25, 0.02, l/2)], [w,l]);
  const pointsH = useMemo(() => [new THREE.Vector3(-w/2 - 0.25, 0, -l/2), new THREE.Vector3(-w/2 - 0.25, h, -l/2)], [w,l,h]);
  const geoW = useMemo(() => new THREE.BufferGeometry().setFromPoints(pointsW), [pointsW]);
  const geoL = useMemo(() => new THREE.BufferGeometry().setFromPoints(pointsL), [pointsL]);
  const geoH = useMemo(() => new THREE.BufferGeometry().setFromPoints(pointsH), [pointsH]);
  return (
    <group>
      <primitive object={new THREE.Line(geoW, mat)} />
      <primitive object={new THREE.Line(geoL, mat)} />
      <primitive object={new THREE.Line(geoH, mat)} />
    </group>
  );
}

function Baseboards({ w, l, visible }: { w: number; l: number; visible: boolean }) {
  if (!visible) return null;
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8e4de', roughness: 0.7 }), []);
  const h = 0.07;
  const d = 0.02;
  return (
    <group>
      <mesh position={[0, h / 2, -l / 2 + d / 2]}><boxGeometry args={[w, h, d]} /><primitive object={mat} attach="material" /></mesh>
      <mesh position={[0, h / 2, l / 2 - d / 2]}><boxGeometry args={[w, h, d]} /><primitive object={mat} attach="material" /></mesh>
      <mesh position={[-w / 2 + d / 2, h / 2, 0]}><boxGeometry args={[d, h, l]} /><primitive object={mat} attach="material" /></mesh>
      <mesh position={[w / 2 - d / 2, h / 2, 0]}><boxGeometry args={[d, h, l]} /><primitive object={mat} attach="material" /></mesh>
    </group>
  );
}

