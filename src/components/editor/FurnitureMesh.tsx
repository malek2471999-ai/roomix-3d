import { useMemo } from 'react';
import * as THREE from 'three';
import type { FurnitureItem } from '../../types';
import { getCatalogItem, itemSize } from '../../utils';

interface Props {
  item: FurnitureItem;
  selected: boolean;
  onSelect: (id: string) => void;
  onDragStart: (id: string, point: THREE.Vector3) => void;
}

export default function FurnitureMesh({ item, selected, onSelect, onDragStart }: Props) {
  const cat = getCatalogItem(item.catalogId);
  const size = itemSize(item);
  const { x: w, y: h, z: d } = size;

  const color = item.color || cat?.defaultColor || '#999';
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: new THREE.Color(color).offsetHSL(0, -0.1, -0.15), roughness: 0.8, metalness: 0.1 }), [color]);
  const fabric = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.02 }), [color]);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: item.material === 'wood' ? color : '#b68a5e', roughness: 0.75, metalness: 0.05 }), [color, item.material]);
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: item.material === 'metal' ? color : '#888', roughness: 0.35, metalness: 0.7 }), [color, item.material]);
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b9dced', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.35 }), []);
  const white = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.6 }), []);

  const common = {
    onPointerDown: (e: any) => { e.stopPropagation(); onSelect(item.id); onDragStart(item.id, e.point); },
    castShadow: true,
    receiveShadow: true,
  };

  const id = item.catalogId;

  return (
    <group position={[item.position.x, item.position.y, item.position.z]} rotation={[item.rotation.x, item.rotation.y, item.rotation.z]}>
      {selected && (
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w + 0.04, h + 0.04, d + 0.04]} />
          <meshBasicMaterial color="#c2a46d" wireframe transparent opacity={0.35} />
        </mesh>
      )}

      {id === 'sofa-3' || id === 'sofa-2' ? (
        <group {...common}>
          <mesh position={[0, h * 0.2, 0]} material={fabric} castShadow receiveShadow><boxGeometry args={[w, h * 0.4, d]} /></mesh>
          <mesh position={[0, h * 0.62, -d * 0.38]} material={fabric} castShadow><boxGeometry args={[w, h * 0.55, d * 0.24]} /></mesh>
          <mesh position={[-w * 0.45, h * 0.45, 0]} material={fabric} castShadow><boxGeometry args={[w * 0.1, h * 0.35, d * 0.9]} /></mesh>
          <mesh position={[w * 0.45, h * 0.45, 0]} material={fabric} castShadow><boxGeometry args={[w * 0.1, h * 0.35, d * 0.9]} /></mesh>
          <mesh position={[0, h * 0.42, d * 0.05]} material={dark} castShadow><boxGeometry args={[w * 0.85, h * 0.08, d * 0.65]} /></mesh>
        </group>
      ) : id === 'armchair' ? (
        <group {...common}>
          <mesh position={[0, h * 0.22, 0]} material={fabric} castShadow receiveShadow><boxGeometry args={[w, h * 0.42, d]} /></mesh>
          <mesh position={[0, h * 0.62, -d * 0.35]} material={fabric} castShadow><boxGeometry args={[w * 0.9, h * 0.55, d * 0.25]} /></mesh>
          <mesh position={[-w * 0.42, h * 0.48, 0]} material={fabric} castShadow><boxGeometry args={[w * 0.16, h * 0.35, d * 0.85]} /></mesh>
          <mesh position={[w * 0.42, h * 0.48, 0]} material={fabric} castShadow><boxGeometry args={[w * 0.16, h * 0.35, d * 0.85]} /></mesh>
        </group>
      ) : id === 'dining-chair' ? (
        <group {...common}>
          <mesh position={[0, h * 0.45, 0]} material={wood} castShadow><boxGeometry args={[w, h * 0.05, d]} /></mesh>
          <mesh position={[0, h * 0.72, -d * 0.42]} material={wood} castShadow><boxGeometry args={[w, h * 0.5, d * 0.08]} /></mesh>
          {[[-1,-1],[1,-1],[-1,1],[1,1]].map(([sx,sz],i) => (
            <mesh key={i} position={[sx*(w/2-0.04), h*0.22, sz*(d/2-0.04)]} material={wood} castShadow><boxGeometry args={[0.05, h*0.44, 0.05]} /></mesh>
          ))}
        </group>
      ) : id === 'office-chair' ? (
        <group {...common}>
          <mesh position={[0, h * 0.42, 0]} material={fabric} castShadow><boxGeometry args={[w * 0.85, h * 0.07, d * 0.85]} /></mesh>
          <mesh position={[0, h * 0.72, -d * 0.35]} material={fabric} castShadow><boxGeometry args={[w * 0.75, h * 0.5, d * 0.1]} /></mesh>
          <mesh position={[0, h * 0.2, 0]} material={metal} castShadow><cylinderGeometry args={[0.04, 0.04, h * 0.35, 12]} /></mesh>
          <mesh position={[0, 0.04, 0]} material={metal} castShadow><cylinderGeometry args={[w * 0.35, w * 0.35, 0.05, 16]} /></mesh>
        </group>
      ) : id === 'bed-queen' || id === 'bed-single' ? (
        <group {...common}>
          <mesh position={[0, h * 0.2, 0]} material={wood} castShadow receiveShadow><boxGeometry args={[w, h * 0.3, d]} /></mesh>
          <mesh position={[0, h * 0.42, 0.05]} material={fabric} castShadow><boxGeometry args={[w * 0.95, h * 0.18, d * 0.9]} /></mesh>
          <mesh position={[0, h * 0.56, -d * 0.35]} material={white} castShadow><boxGeometry args={[w * 0.7, h * 0.1, d * 0.18]} /></mesh>
          <mesh position={[0, h * 0.7, -d / 2 + 0.04]} material={dark} castShadow><boxGeometry args={[w, h * 0.9, 0.08]} /></mesh>
        </group>
      ) : id === 'dining-table' || id === 'desk' || id === 'coffee-table' || id === 'side-table' ? (
        <group {...common}>
          <mesh position={[0, h - 0.03, 0]} material={wood} castShadow receiveShadow><boxGeometry args={[w, 0.06, d]} /></mesh>
          {[[-1,-1],[1,-1],[-1,1],[1,1]].map(([sx,sz],i) => (
            <mesh key={i} position={[sx*(w/2-0.07), (h-0.06)/2, sz*(d/2-0.07)]} material={wood} castShadow><boxGeometry args={[0.06, h-0.06, 0.06]} /></mesh>
          ))}
        </group>
      ) : id === 'wardrobe' || id === 'cabinet' || id === 'tv-stand' ? (
        <group {...common}>
          <mesh position={[0, h / 2, 0]} material={wood} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
          <mesh position={[-w * 0.01, h * 0.5, d / 2 + 0.006]} material={dark} castShadow><boxGeometry args={[0.01, h * 0.9, 0.01]} /></mesh>
          <mesh position={[w * 0.08, h * 0.5, d / 2 + 0.02]} material={metal} castShadow><boxGeometry args={[0.08, 0.02, 0.02]} /></mesh>
          <mesh position={[-w * 0.08, h * 0.5, d / 2 + 0.02]} material={metal} castShadow><boxGeometry args={[0.08, 0.02, 0.02]} /></mesh>
        </group>
      ) : id === 'shelf' ? (
        <group {...common}>
          <mesh position={[0, h / 2, 0]} material={wood} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
          {[0.2,0.4,0.6,0.8].map((r,i) => (
            <mesh key={i} position={[0, h * r, 0]} material={dark} castShadow><boxGeometry args={[w - 0.04, 0.03, d - 0.02]} /></mesh>
          ))}
        </group>
      ) : id === 'floor-lamp' ? (
        <group {...common}>
          <mesh position={[0, 0.03, 0]} material={metal} castShadow><cylinderGeometry args={[w * 0.35, w * 0.4, 0.06, 16]} /></mesh>
          <mesh position={[0, h * 0.45, 0]} material={metal} castShadow><cylinderGeometry args={[0.02, 0.02, h * 0.85, 10]} /></mesh>
          <mesh position={[0, h * 0.88, 0]} material={new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: '#fff2c4', emissiveIntensity: 0.3 })} castShadow><cylinderGeometry args={[w * 0.45, w * 0.3, h * 0.2, 16, 1, true]} /></mesh>
        </group>
      ) : id === 'table-lamp' ? (
        <group {...common}>
          <mesh position={[0, 0.02, 0]} material={metal} castShadow><cylinderGeometry args={[w * 0.35, w * 0.4, 0.04, 16]} /></mesh>
          <mesh position={[0, h * 0.35, 0]} material={metal} castShadow><cylinderGeometry args={[0.015, 0.015, h * 0.5, 10]} /></mesh>
          <mesh position={[0, h * 0.72, 0]} material={new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: '#fff2c4', emissiveIntensity: 0.25 })} castShadow><coneGeometry args={[w * 0.5, h * 0.4, 16, 1, true]} /></mesh>
        </group>
      ) : id === 'ceiling-light' ? (
        <group {...common}>
          <mesh position={[0, h / 2, 0]} material={new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: '#fff6d8', emissiveIntensity: 0.6 })} castShadow>
            <cylinderGeometry args={[w * 0.5, w * 0.5, h, 20]} />
          </mesh>
        </group>
      ) : id.startsWith('kitchen-') ? (
        <group {...common}>
          <mesh position={[0, h * 0.45, 0]} material={wood} castShadow receiveShadow><boxGeometry args={[w, h * 0.9, d]} /></mesh>
          <mesh position={[0, h - 0.025, 0]} material={white} castShadow receiveShadow><boxGeometry args={[w + 0.04, 0.05, d + 0.04]} /></mesh>
          <mesh position={[0, h * 0.45, d / 2 + 0.012]} material={dark}><boxGeometry args={[0.012, h * 0.76, 0.012]} /></mesh>
          {id === 'kitchen-island' && (
            <mesh position={[w * 0.12, h + 0.005, 0]} material={metal}><cylinderGeometry args={[w * 0.13, w * 0.13, 0.02, 20]} /></mesh>
          )}
        </group>
      ) : id === 'refrigerator' ? (
        <group {...common}>
          <mesh position={[0, h / 2, 0]} material={metal} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
          <mesh position={[0, h * 0.66, d / 2 + 0.01]} material={dark}><boxGeometry args={[w, 0.012, 0.012]} /></mesh>
          <mesh position={[w * 0.32, h * 0.78, d / 2 + 0.02]} material={dark} castShadow><boxGeometry args={[0.025, h * 0.16, 0.025]} /></mesh>
          <mesh position={[w * 0.32, h * 0.38, d / 2 + 0.02]} material={dark} castShadow><boxGeometry args={[0.025, h * 0.18, 0.025]} /></mesh>
        </group>
      ) : id === 'bathroom-vanity' ? (
        <group {...common}>
          <mesh position={[0, h * 0.43, 0]} material={wood} castShadow receiveShadow><boxGeometry args={[w, h * 0.86, d]} /></mesh>
          <mesh position={[0, h - 0.025, 0]} material={white} castShadow><boxGeometry args={[w + 0.03, 0.05, d + 0.03]} /></mesh>
          <mesh position={[0, h + 0.01, 0]} material={white}><cylinderGeometry args={[w * 0.24, w * 0.2, 0.03, 20]} /></mesh>
        </group>
      ) : id === 'toilet' ? (
        <group {...common}>
          <mesh position={[0, h * 0.86, -d * 0.28]} material={white} castShadow><boxGeometry args={[w, h * 0.28, d * 0.28]} /></mesh>
          <mesh position={[0, h * 0.32, d * 0.08]} material={white} castShadow receiveShadow><cylinderGeometry args={[w * 0.42, w * 0.32, h * 0.55, 22]} /></mesh>
          <mesh position={[0, h * 0.6, d * 0.08]} material={white} castShadow><cylinderGeometry args={[w * 0.46, w * 0.46, 0.035, 22]} /></mesh>
        </group>
      ) : id === 'bathtub' ? (
        <group {...common}>
          <mesh position={[0, h * 0.5, 0]} material={white} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
          <mesh position={[0, h + 0.002, 0]} material={glass}><boxGeometry args={[w * 0.84, 0.02, d * 0.7]} /></mesh>
          <mesh position={[-w * 0.42, h + 0.06, 0]} material={metal} castShadow><cylinderGeometry args={[0.015, 0.015, 0.12, 10]} /></mesh>
        </group>
      ) : id === 'shower-screen' ? (
        <group {...common}>
          <mesh position={[0, h / 2, 0]} material={glass}><boxGeometry args={[w, h, d]} /></mesh>
          <mesh position={[0, h / 2, -d / 2]} material={metal} castShadow><boxGeometry args={[w + 0.01, h, 0.025]} /></mesh>
          <mesh position={[0, h / 2, d / 2]} material={metal} castShadow><boxGeometry args={[w + 0.01, h, 0.025]} /></mesh>
        </group>
      ) : id === 'door' || id === 'sliding-door' ? (
        <group {...common}>
          <mesh position={[0, h / 2, 0]} material={wood} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
          <mesh position={[w * 0.3, h * 0.45, d / 2 + 0.015]} material={metal} castShadow><sphereGeometry args={[0.03, 12, 12]} /></mesh>
          {id === 'sliding-door' && <mesh position={[-w * 0.2, h / 2, 0.001]} material={glass}><boxGeometry args={[w * 0.45, h * 0.9, d * 0.4]} /></mesh>}
        </group>
      ) : id === 'window' ? (
        <group {...common}>
          <mesh position={[0, h / 2, 0]} material={white} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
          <mesh position={[0, h / 2, 0]} material={glass}><boxGeometry args={[w * 0.88, h * 0.85, d * 0.5]} /></mesh>
          <mesh position={[0, h / 2, d / 2]} material={white}><boxGeometry args={[0.04, h, d + 0.01]} /></mesh>
          <mesh position={[0, h / 2, d / 2]} material={white}><boxGeometry args={[w, 0.04, d + 0.01]} /></mesh>
        </group>
      ) : id === 'rug' ? (
        <group {...common}>
          <mesh position={[0, h / 2, 0]} material={fabric} receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
          <mesh position={[0, h / 2 + 0.001, 0]} rotation={[-Math.PI/2,0,0]}>
            <planeGeometry args={[w * 0.9, d * 0.9]} />
            <meshStandardMaterial color={new THREE.Color(color).offsetHSL(0,0,0.08)} roughness={1} />
          </mesh>
        </group>
      ) : id === 'plant' ? (
        <group {...common}>
          <mesh position={[0, h * 0.15, 0]} material={new THREE.MeshStandardMaterial({ color: '#8a5a3a', roughness: 0.9 })} castShadow><cylinderGeometry args={[w * 0.35, w * 0.25, h * 0.3, 14]} /></mesh>
          <mesh position={[0, h * 0.6, 0]} material={new THREE.MeshStandardMaterial({ color, roughness: 1 })} castShadow><sphereGeometry args={[w * 0.45, 14, 12]} /></mesh>
          <mesh position={[w*0.15, h*0.75, 0]} material={new THREE.MeshStandardMaterial({ color: new THREE.Color(color).offsetHSL(0,0,-0.1), roughness: 1 })} castShadow><sphereGeometry args={[w * 0.3, 12, 10]} /></mesh>
        </group>
      ) : id === 'tv' ? (
        <group {...common}>
          <mesh position={[0, h / 2, 0]} material={new THREE.MeshStandardMaterial({ color: '#1a1d21', roughness: 0.3, metalness: 0.2 })} castShadow><boxGeometry args={[w, h, d]} /></mesh>
          <mesh position={[0, h / 2, d / 2 + 0.001]} material={new THREE.MeshStandardMaterial({ color: '#2a3a4a', roughness: 0.1, metalness: 0.3, emissive: '#1a2a3a', emissiveIntensity: 0.2 })}><boxGeometry args={[w * 0.94, h * 0.9, 0.01]} /></mesh>
        </group>
      ) : id === 'art' ? (
        <group {...common}>
          <mesh position={[0, h / 2, 0]} material={new THREE.MeshStandardMaterial({ color: '#8a6a4a', roughness: 0.7 })} castShadow><boxGeometry args={[w, h, d]} /></mesh>
          <mesh position={[0, h / 2, d / 2 + 0.001]} material={new THREE.MeshStandardMaterial({ color, roughness: 0.8 })}><boxGeometry args={[w * 0.88, h * 0.84, 0.01]} /></mesh>
        </group>
      ) : (
        <group {...common}>
          <mesh position={[0, h / 2, 0]} material={new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: item.material === 'metal' ? 0.5 : 0.1 })} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
        </group>
      )}
    </group>
  );
}
