import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MODEL_PATHS_LOW, PALETTE, ROAD_CURVE, WORLD } from '../config/sceneConfig';
import { getTerrainHeight, isInRavine } from '../utils/terrainMath';
import { smoothstep } from '../utils/seededRandom';
import type { DeviceProfile, QualityTier } from '../hooks/useDeviceTier';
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
import { EnergyVeins } from './EnergyVeins';
import { DistantLightning } from './DistantLightning';
import { PerformanceProbe } from './PerformanceProbe';
import { WorldInscriptions } from './WorldInscriptions';
import { preloadSpectralFonts } from './SpectralText';
import { Motorcycle } from './Motorcycle';
import { Atmosphere } from './Atmosphere';
import { CameraRig } from './CameraRig';
import { PostEffects } from './PostEffects';
import { WallLantern } from './Lanterns';

// Preload only ultra-light LOW-LOD models on startup so initial download stays < 7 MB
Object.values(MODEL_PATHS_LOW).forEach((url) => useGLTF.preload(url));

interface ExperienceProps {
  profile: DeviceProfile;
  isAutoMode: boolean;
  onAutoDowngrade: (tier: QualityTier) => void;
  onDprChange: (dpr: number) => void;
  onLightningFlash?: () => void;
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
}

/**
 * One-shot shader precompiler reducing first-scroll hitching as chapters enter frustum.
 */
function ShaderPrecompiler() {
  const { gl, scene, camera } = useThree();
  const compiledRef = useRef(false);
  useEffect(() => {
    if (compiledRef.current) return;
    compiledRef.current = true;
    preloadSpectralFonts();
    const id = window.setTimeout(() => {
      const anyGl = gl as unknown as {
        compileAsync?: (s: THREE.Scene, c: THREE.Camera) => Promise<unknown>;
        compile: (s: THREE.Scene, c: THREE.Camera) => void;
      };
      if (typeof anyGl.compileAsync === 'function') {
        anyGl.compileAsync(scene, camera).catch(() => {
          try {
            anyGl.compile(scene, camera);
          } catch {}
        });
      } else {
        try {
          anyGl.compile(scene, camera);
        } catch {}
      }
    }, 100);
    return () => window.clearTimeout(id);
  }, [gl, scene, camera]);
  return null;
}

function AvenueLanternPosts({
  scrollStateRef,
  enableShadows,
}: {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  enableShadows: boolean;
}) {
  const posts = useMemo(() => {
    const specs: Array<{ u: number; side: number; trigger: number; flicker: number }> = [
      { u: 0.16, side: -1, trigger: 0.11, flicker: 0.4 },
      { u: 0.25, side: 1, trigger: 0.2, flicker: 1.8 },
      { u: 0.35, side: -1, trigger: 0.3, flicker: 3.1 },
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
      const trail = 1 - smoothstep(post.trigger + 0.22, post.trigger + 0.34, p);
      l.intensity = 16 * ignite * trail;
    });
  });

  return (
    <group name="avenue_lantern_posts">
      {posts.map((post, idx) => (
        <group key={post.key} position={[post.x, post.y, post.z]} rotation={[0, post.yaw, 0]}>
          <mesh position={[0, 1.85, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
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
            lowQuality={false}
            flickerOffset={post.flicker}
          />
          <pointLight
            ref={(el) => {
              lightRefs.current[idx] = el;
            }}
            position={[0, 3.25, -0.6]}
            color={PALETTE.lanternFlame}
            intensity={0}
            distance={17}
            decay={1.85}
          />
        </group>
      ))}
    </group>
  );
}

export function Experience({
  profile,
  isAutoMode,
  onAutoDowngrade,
  onDprChange,
  onLightningFlash,
  scrollStateRef,
}: ExperienceProps) {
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

      {profile.enableEnvironment && (
        <Environment resolution={128} frames={1} environmentIntensity={0.42}>
          <Lightformer form="circle" intensity={2.9} color="#dedad2" position={[0, 20, -60]} scale={22} />
          <Lightformer form="ring" intensity={0.78} color="#5e636b" position={[0, 26, 0]} rotation={[Math.PI / 2, 0, 0]} scale={34} />
          <Lightformer form="rect" intensity={0.72} color="#e09048" position={[-14, 5, 0]} rotation={[0, Math.PI / 2, 0]} scale={[12, 4, 1]} />
          <Lightformer form="rect" intensity={0.72} color="#e09048" position={[14, 5, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[12, 4, 1]} />
        </Environment>
      )}

      <hemisphereLight args={['#464c56', '#0d0e11', 0.56]} />

      <directionalLight
        position={[24, 52, -95]}
        intensity={1.9}
        color={PALETTE.moonLight}
        castShadow={profile.enableShadows}
        shadow-mapSize={[profile.shadowMapSize, profile.shadowMapSize]}
        shadow-camera-near={5}
        shadow-camera-far={340}
        shadow-camera-left={-75}
        shadow-camera-right={75}
        shadow-camera-top={95}
        shadow-camera-bottom={-95}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      />

      <directionalLight position={[-18, 18, 52]} intensity={0.42} color="#686f7a" />
      {profile.enableLightning && <DistantLightning onFlash={onLightningFlash} />}
      <PerformanceProbe
        tier={profile.tier}
        isAutoMode={isAutoMode}
        minDpr={profile.dpr[0]}
        maxDpr={profile.dpr[1]}
        onAutoDowngrade={onAutoDowngrade}
        onDprChange={onDprChange}
      />

      <MidnightSky />

      <Suspense fallback={null}>
        <CemeteryTerrain
          anisotropy={profile.anisotropy}
          enableShadows={profile.enableShadows}
        />
        {profile.enableEnergyVeins && <EnergyVeins scrollStateRef={scrollStateRef} />}
        <IronGate
          scrollStateRef={scrollStateRef}
          enableShadows={profile.enableShadows}
          lowQuality={profile.useLowLodModels}
        />
        <DeadForest
          count={profile.treeCount}
          enableShadows={profile.enableForestShadows}
          lowQuality={profile.useLowLodModels}
        />
        <Tombstones
          count={profile.tombstoneCount}
          enableShadows={false}
          lowQuality={profile.useLowLodModels}
        />
        <EnvironmentalDebris
          rockCount={profile.rockCount}
          leafCount={profile.leafCount}
          enableShadows={false}
        />
        <DiscoveryMonument
          scrollStateRef={scrollStateRef}
          enableShadows={profile.enableShadows}
          lowQuality={profile.tier === 'low'}
        />
        <RuinedBridge
          scrollStateRef={scrollStateRef}
          enableShadows={profile.enableShadows}
        />
        <GridlockCity
          scrollStateRef={scrollStateRef}
          lowQuality={profile.tier === 'low'}
        />
        <Mausoleum
          scrollStateRef={scrollStateRef}
          enableShadows={profile.enableShadows}
          lowQuality={profile.tier === 'low'}
        />
        <LocalCodeMonolith
          scrollStateRef={scrollStateRef}
          enableShadows={profile.enableShadows}
          lowQuality={profile.tier === 'low'}
        />
        <ArchitectAltar
          scrollStateRef={scrollStateRef}
          enableShadows={profile.enableShadows}
        />
        <AvenueLanternPosts
          scrollStateRef={scrollStateRef}
          enableShadows={false}
        />
        <GhostSilhouettes scrollStateRef={scrollStateRef} />
        <WorldInscriptions
          scrollStateRef={scrollStateRef}
          lowQuality={profile.tier === 'low'}
        />
        <Motorcycle
          scrollStateRef={scrollStateRef}
          bikeWorldPoseRef={bikeWorldPoseRef}
          enableShadows={profile.enableShadows}
          enableHeadlightShadow={profile.tier === 'cinematic'}
          lowQuality={profile.tier === 'low'}
        />
        <ShaderPrecompiler />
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

      <PostEffects
        enabled={profile.enablePostProcessing}
        enableNoise={profile.enableNoise}
      />
    </>
  );
}
