import { memo, Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MODEL_PATHS_LOW, PALETTE, ROAD_CURVE, WORLD } from '../config/sceneConfig';
import { getTerrainHeight, isInRavine } from '../utils/terrainMath';
import { smoothstep } from '../utils/seededRandom';
import type { DeviceProfile } from '../hooks/useDeviceTier';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { MidnightSky } from './MidnightSky';
import { CemeteryTerrain } from './CemeteryTerrain';
import { IronGate } from './IronGate';
import { DeadForest } from './DeadForest';
import { Tombstones } from './Tombstones';
import { RuinedBridge } from './RuinedBridge';
import { DiscoveryMonument } from './DiscoveryMonument';
import { GridlockCity } from './GridlockCity';
import { Mausoleum } from './Mausoleum';
import { LocalCodeMonolith } from './LocalCodeMonolith';
import { ArchitectAltar } from './ArchitectAltar';
import { EnvironmentalDebris } from './EnvironmentalDebris';
import { GhostSilhouettes } from './GhostSilhouettes';
import { WorldPngTypography } from './WorldPngTypography';
import { PerformanceProbe } from './PerformanceProbe';
import { Motorcycle } from './Motorcycle';
import { Atmosphere } from './Atmosphere';
import { CameraRig } from './CameraRig';
import { WallLantern } from './Lanterns';

// Preload only essential Ch 01–02 ultra-light GLBs on initial startup (< 2 MB)
useGLTF.preload(MODEL_PATHS_LOW.motorcycle);
useGLTF.preload(MODEL_PATHS_LOW.gate);
useGLTF.preload(MODEL_PATHS_LOW.deadTree);
useGLTF.preload(MODEL_PATHS_LOW.lantern);

interface ExperienceProps {
  profile: DeviceProfile;
  onDprChange: (dpr: number) => void;
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
}

// Changing the number of point lights recompiles every lit material.
// Preserve the animated lights in their groups and render through fixed slots.
function ChapterLights() {
  const sources = useRef<THREE.PointLight[]>([]);
  const slots = useMemo(() => Array.from({ length: 8 }, () => new THREE.PointLight(0, 0)), []);
  const group = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const lights = sources.current;
    group.current!.parent!.traverse(node => {
      if (node instanceof THREE.PointLight && node.parent !== group.current && node.layers.isEnabled(0)) {
        node.layers.disable(0);
        lights.push(node);
      }
    });
    return () => {
      lights.forEach(light => light.layers.enable(0));
      lights.length = 0;
    };
  }, [slots]);

  // Keep the nearest active lights when chapters overlap.
  const position = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    const lights = sources.current;
    for (const light of lights) {
      let parent: THREE.Object3D | null = light;
      while (parent?.visible) parent = parent.parent;
      light.userData.cameraDistance = parent || !light.intensity
        ? Infinity
        : light.getWorldPosition(position).distanceToSquared(camera.position);
    }
    lights.sort((a, b) => a.userData.cameraDistance - b.userData.cameraDistance);
    slots.forEach((slot, i) => {
      const light = lights[i];
      if (!light || !Number.isFinite(light.userData.cameraDistance)) {
        slot.intensity = 0;
        return;
      }
      slot.position.setFromMatrixPosition(light.matrixWorld);
      slot.color.copy(light.color);
      slot.intensity = light.intensity;
      slot.distance = light.distance;
      slot.decay = light.decay;
    });
  });
  return <group ref={group}>{slots.map(light => <primitive key={light.uuid} object={light} />)}</group>;
}

/**
 * Progressive chapter GLB preloader: prepares Tombstone ahead of Ch 03 and
 * Mausoleum ahead of Ch 05 without loading everything at startup.
 */
function ProgressiveAssetPreloader({
  scrollStateRef,
}: {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
}) {
  const preloadedTomb = useRef(false);
  const preloadedMausoleum = useRef(false);

  useFrame(() => {
    const p = scrollStateRef.current.smoothProgress;
    if (!preloadedTomb.current && p > 0.14) {
      preloadedTomb.current = true;
      useGLTF.preload(MODEL_PATHS_LOW.tombstone);
    }
    if (!preloadedMausoleum.current && p > 0.42) {
      preloadedMausoleum.current = true;
      useGLTF.preload(MODEL_PATHS_LOW.mausoleum);
    }
  });
  return null;
}

function AvenueLanternPosts({
  scrollStateRef,
}: {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
}) {
  const posts = useMemo(() => {
    const specs: Array<{ u: number; side: number; trigger: number; flicker: number }> = [
      { u: 0.16, side: -1, trigger: 0.11, flicker: 0.4 },
      { u: 0.25, side: 1, trigger: 0.2, flicker: 1.8 },
      // Keep the lantern out of the camera during the tomb reveal.
      { u: 0.35, side: 1, trigger: 0.3, flicker: 3.1 },
      { u: 0.46, side: 1, trigger: 0.41, flicker: 4.5 },
      { u: 0.72, side: 1, trigger: 0.67, flicker: 5.2 },
      { u: 0.84, side: -1, trigger: 0.79, flicker: 6.4 },
    ];
    const p = new THREE.Vector3();
    const t = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3();

    return specs
      .map((spec, idx) => {
        ROAD_CURVE.getPointAt(spec.u, p);
        if (isInRavine(p.z) > 0.2) return null;
        ROAD_CURVE.getTangentAt(spec.u, t).normalize();
        right.crossVectors(t, up).normalize();
        const x = p.x + right.x * (WORLD.roadWidth * 0.5 + 1.2) * spec.side;
        const z = p.z + right.z * (WORLD.roadWidth * 0.5 + 1.2) * spec.side;
        const y = getTerrainHeight(x, z);
        const yaw = Math.atan2(-right.x * spec.side, -right.z * spec.side) + Math.PI;
        return { key: idx, x, y, z, yaw, trigger: spec.trigger, flicker: spec.flicker };
      })
      .filter((v): v is NonNullable<typeof v> => v !== null);
  }, []);

  const lightRefs = useRef<Array<THREE.PointLight | null>>([]);

  useFrame(() => {
    const p = scrollStateRef.current.smoothProgress;
    posts.forEach((post, idx) => {
      const l = lightRefs.current[idx];
      if (!l) return;
      const ignite = smoothstep(post.trigger - 0.05, post.trigger + 0.03, p);
      const trail = 1 - smoothstep(post.trigger + 0.2, post.trigger + 0.3, p);
      l.intensity = 12 * ignite * trail;
    });
  });

  return (
    <group name="avenue_lantern_posts">
      {posts.map((post, idx) => (
        <group key={post.key} position={[post.x, post.y, post.z]} rotation={[0, post.yaw, 0]}>
          <mesh position={[0, 1.85, 0]}>
            <boxGeometry args={[0.42, 3.7, 0.42]} />
            <meshStandardMaterial color="#23252a" roughness={0.9} metalness={0.05} />
          </mesh>
          <mesh position={[0, 3.78, 0]}>
            <boxGeometry args={[0.56, 0.24, 0.56]} />
            <meshStandardMaterial color="#2a2c31" roughness={0.86} />
          </mesh>
          <WallLantern
            position={[0, 3.15, -0.24]}
            rotation={[0, 0, 0]}
            scale={0.023}
            withLight={false}
            lowQuality
            flickerOffset={post.flicker}
          />
          <pointLight
            ref={(el) => {
              lightRefs.current[idx] = el;
            }}
            position={[0, 3.25, -0.6]}
            color={PALETTE.lanternFlame}
            intensity={0}
            distance={16}
            decay={1.85}
          />
        </group>
      ))}
    </group>
  );
}

/**
 * Single universally optimized low-resource 3D experience:
 * Zero FBO post-processing, zero Environment cubemap passes, zero dynamic shadow maps,
 * ultra-light LOD GLBs, distance fog, and progressive transparent PNG world typography.
 */
export const Experience = memo(function Experience({ profile, onDprChange, scrollStateRef }: ExperienceProps) {
  const bikeWorldPoseRef = useRef({
    position: new THREE.Vector3(0, 0, 20),
    forward: new THREE.Vector3(0, 0, -1),
    right: new THREE.Vector3(1, 0, 0),
    bankAngle: 0,
    u: 0.032,
  });

  return (
    <>
      <color attach="background" args={[PALETTE.skyZenith]} />
      <fogExp2 attach="fog" args={[PALETTE.fogColor, 0.0128]} />

      {/* Carefully authored atmospheric lighting without expensive shadow/IBL passes */}
      <hemisphereLight args={['#58606d', '#0d0e11', 0.82]} />
      <directionalLight position={[24, 52, -95]} intensity={1.95} color={PALETTE.moonLight} />
      <directionalLight position={[-18, 18, 52]} intensity={0.55} color="#767f8c" />

      <PerformanceProbe
        minDpr={profile.dpr[0]}
        maxDpr={profile.dpr[1]}
        onDprChange={onDprChange}
      />
      <ProgressiveAssetPreloader scrollStateRef={scrollStateRef} />

      <MidnightSky />

      <Suspense fallback={null}>
        <CemeteryTerrain anisotropy={profile.anisotropy} enableShadows={false} />
        <IronGate scrollStateRef={scrollStateRef} enableShadows={false} lowQuality />
        <DeadForest count={profile.treeCount} enableShadows={false} lowQuality />
        <Tombstones count={profile.tombstoneCount} enableShadows={false} lowQuality />
        <EnvironmentalDebris
          rockCount={profile.rockCount}
          leafCount={profile.leafCount}
          enableShadows={false}
        />
        <DiscoveryMonument scrollStateRef={scrollStateRef} enableShadows={false} lowQuality />
        <RuinedBridge scrollStateRef={scrollStateRef} enableShadows={false} />
        <GridlockCity scrollStateRef={scrollStateRef} lowQuality />
        <Mausoleum scrollStateRef={scrollStateRef} enableShadows={false} lowQuality />
        <LocalCodeMonolith scrollStateRef={scrollStateRef} enableShadows={false} lowQuality />
        <ArchitectAltar scrollStateRef={scrollStateRef} enableShadows={false} />
        <AvenueLanternPosts scrollStateRef={scrollStateRef} />
        <GhostSilhouettes scrollStateRef={scrollStateRef} />
        <WorldPngTypography scrollStateRef={scrollStateRef} isMobile={profile.isMobile} />
        <Motorcycle
          scrollStateRef={scrollStateRef}
          bikeWorldPoseRef={bikeWorldPoseRef}
          enableShadows={false}
          enableHeadlightShadow={false}
          lowQuality
        />
        <ChapterLights />
      </Suspense>

      <Atmosphere
        fogCardCount={profile.fogCardCount}
        emberCount={profile.emberCount}
        dustCount={profile.dustCount}
        bikeWorldPoseRef={bikeWorldPoseRef}
      />

      <CameraRig
        scrollStateRef={scrollStateRef}
        bikeWorldPoseRef={bikeWorldPoseRef}
        isMobile={profile.isMobile}
      />
    </>
  );
});
