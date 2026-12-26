import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface DistantLightningProps {
  onFlash?: () => void;
}

/**
 * Subtle occasional distant sheet lightning illuminating the storm horizon
 * and dead-tree silhouettes without strobing or cheap jumpscares.
 */
export function DistantLightning({ onFlash }: DistantLightningProps) {
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const stateRef = useRef({ nextFlash: 9.5, age: -1 });

  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime();
    const s = stateRef.current;

    if (t >= s.nextFlash) {
      s.age = 0;
      s.nextFlash = t + 12.5 + Math.random() * 9.0;
      onFlash?.();
    }

    let intensity = 0;
    if (s.age >= 0) {
      s.age += dt;
      // Restrained double-pulse sheet lightning envelope fading cleanly over 0.9s
      if (s.age < 0.08) intensity = (s.age / 0.08) * 1.65;
      else if (s.age < 0.22) intensity = (1 - (s.age - 0.08) / 0.14) * 1.1;
      else if (s.age < 0.34) intensity = ((s.age - 0.22) / 0.12) * 1.95;
      else if (s.age < 0.95) intensity = Math.pow(1 - (s.age - 0.34) / 0.61, 2.2) * 1.65;
      else s.age = -1;
    }

    if (lightRef.current) {
      lightRef.current.intensity = intensity;
    }
  });

  return (
    <directionalLight
      ref={lightRef}
      position={[-40, 85, -340]}
      color="#d6dce6"
      intensity={0}
      castShadow={false}
    />
  );
}
