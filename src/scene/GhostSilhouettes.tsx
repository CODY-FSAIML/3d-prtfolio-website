import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from '../utils/terrainMath';
import { smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';

interface GhostSilhouettesProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
}

interface GhostSpot {
  x: number;
  z: number;
  rotY: number;
  appearStart: number;
  peak: number;
  fadeEnd: number;
  scale: number;
}

/**
 * Restrained, eerie distant ghostly figures barely visible inside the fog in
 * Chapter II (haunted forest) and Chapter V (Ghost Protocol mausoleum courtyard).
 * They materialize quietly at a distance and dissolve before the bike nears —
 * pure atmospheric dread with zero cheap jumpscares.
 */
export function GhostSilhouettes({ scrollStateRef }: GhostSilhouettesProps) {
  const ghostMatRefs = useRef<Array<THREE.ShaderMaterial | null>>([]);
  const ghostGroupRefs = useRef<Array<THREE.Group | null>>([]);

  const ghosts = useMemo<GhostSpot[]>(
    () => [
      // Ch II: watching silently between dead tree trunks
      { x: -8.5, z: -26, rotY: 0.7, appearStart: 0.14, peak: 0.21, fadeEnd: 0.27, scale: 1.05 },
      { x: 10.2, z: -48, rotY: -0.9, appearStart: 0.22, peak: 0.29, fadeEnd: 0.35, scale: 1.15 },
      // Ch V: silent sentinels flanking the awakening mausoleum
      { x: -6.8, z: -188, rotY: 0.35, appearStart: 0.65, peak: 0.74, fadeEnd: 0.83, scale: 1.18 },
      { x: 12.6, z: -196, rotY: -0.65, appearStart: 0.69, peak: 0.77, fadeEnd: 0.86, scale: 1.1 },
    ],
    []
  );

  // Subtle hooded apparition shader (soft Fresnel rim fade, desaturated ash-silver)
  const makeGhostShader = () =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uOpacity: { value: 0 },
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#aeb6c2') },
      },
      vertexShader: `
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormalV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform float uTime;
        uniform vec3 uColor;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        varying vec2 vUv;
        void main() {
          float fres = 1.0 - abs(dot(normalize(vNormalV), normalize(vViewPos)));
          float verticalFade = smoothstep(0.0, 0.38, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y));
          float wisp = 0.85 + 0.15 * sin(uTime * 1.4 + vUv.y * 8.0);
          float alpha = pow(fres, 1.35) * verticalFade * uOpacity * wisp;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });

  // Precompute ground Y once instead of running 320-sample road proximity inside useFrame
  const ghostHeights = useMemo(
    () => ghosts.map((g) => getTerrainHeight(g.x, g.z)),
    [ghosts]
  );

  const shaders = useMemo(() => ghosts.map(() => makeGhostShader()), [ghosts]);

  useEffect(() => {
    return () => {
      shaders.forEach((s) => s.dispose());
    };
  }, [shaders]);

  useFrame(({ clock }) => {
    const p = scrollStateRef.current.smoothProgress;
    const t = clock.getElapsedTime();

    ghosts.forEach((g, i) => {
      const grp = ghostGroupRefs.current[i];
      const mat = ghostMatRefs.current[i];
      if (!grp || !mat) return;

      const fadeIn = smoothstep(g.appearStart, g.peak, p);
      const fadeOut = 1 - smoothstep(g.peak, g.fadeEnd, p);
      const vis = fadeIn * fadeOut * 0.34;
      grp.visible = vis > 0.006;
      if (grp.visible) {
        grp.position.y = ghostHeights[i] + Math.sin(t * 0.85 + i) * 0.09;
        mat.uniforms.uOpacity.value = vis;
        mat.uniforms.uTime.value = t;
      }
    });
  });

  return (
    <group name="ghost_silhouettes">
      {ghosts.map((g, i) => {
        const mat = shaders[i];
        ghostMatRefs.current[i] = mat;
        return (
          <group
            key={i}
            ref={(el) => {
              ghostGroupRefs.current[i] = el;
            }}
            position={[g.x, ghostHeights[i], g.z]}
            rotation={[0, g.rotY, 0]}
            scale={g.scale}
            visible={false}
          >
            {/* Draped cloak body */}
            <mesh position={[0, 1.05, 0]} material={mat}>
              <coneGeometry args={[0.46, 2.2, 10, 1, true]} />
            </mesh>
            {/* Hooded head */}
            <mesh position={[0, 2.02, 0]} material={mat}>
              <sphereGeometry args={[0.21, 10, 10]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
