import { useRef, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

interface Props {
  mode: 'orbit' | 'first';
  target: [number, number, number];
  onReady?: (controls: any) => void;
}

export function CameraController({ mode, target, onReady }: Props) {
  const orbitRef = useRef<any>(null);
  const { camera, gl } = useThree();
  const keys = useRef<Record<string, boolean>>({});
  const yaw = useRef(0);
  const pitch = useRef(0);
  const lookSpeed = 0.002;

  useEffect(() => { onReady?.(orbitRef.current); }, [onReady]);

  useEffect(() => {
    if (mode === 'orbit') {
      camera.position.set(target[0] + 5, 5, target[2] + 5);
      camera.lookAt(target[0], target[1], target[2]);
      if (orbitRef.current) {
        orbitRef.current.target.set(target[0], target[1], target[2]);
        orbitRef.current.update();
      }
    } else {
      camera.position.set(0, 1.6, 0);
      yaw.current = 0; pitch.current = 0;
      camera.rotation.set(0, 0, 0, 'YXZ');
    }
  }, [mode]); // eslint-disable-line

  useEffect(() => {
    const down = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = true; };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  // pointer look for first person
  useEffect(() => {
    if (mode !== 'first') return;
    const el = gl.domElement;
    let dragging = false;
    let lastX = 0, lastY = 0;
    const onDown = (e: PointerEvent) => { if (e.button === 0) { dragging = true; lastX = e.clientX; lastY = e.clientY; } };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      yaw.current -= dx * lookSpeed;
      pitch.current -= dy * lookSpeed;
      pitch.current = Math.max(-1.2, Math.min(1.2, pitch.current));
    };
    const onUp = () => { dragging = false; };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => { el.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
  }, [mode, gl]);

  useFrame((_, delta) => {
    if (mode !== 'first') return;
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw.current;
    camera.rotation.x = pitch.current;

    const speed = (keys.current['shift'] ? 3 : 1.6) * delta;
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0; forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize().negate();
    // fix right vector
    right.set(Math.sin(yaw.current - Math.PI / 2), 0, Math.cos(yaw.current - Math.PI / 2));

    const move = new THREE.Vector3();
    if (keys.current['w'] || keys.current['arrowup']) move.add(forward);
    if (keys.current['s'] || keys.current['arrowdown']) move.sub(forward);
    if (keys.current['d'] || keys.current['arrowright']) move.add(right);
    if (keys.current['a'] || keys.current['arrowleft']) move.sub(right);
    if (move.lengthSq() > 0) { move.normalize().multiplyScalar(speed); camera.position.add(move); }
    camera.position.y = 1.6;
  });

  if (mode === 'orbit') {
    return <OrbitControls ref={orbitRef} makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2.05} minDistance={1} maxDistance={30} target={target} />;
  }
  return null;
}
