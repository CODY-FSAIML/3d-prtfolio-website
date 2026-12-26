import { Suspense, useMemo, useRef } from 'react';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MODEL_PATHS, PALETTE, ROAD_CURVE, WORLD } from '../config/sceneConfig';
import { getTerrainHeight } from '../utils/terrainMath';
import type { DeviceProfile } from '../hooks/useDeviceTier';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { MidnightSky } from './MidnightSky';
import { CemeteryTerrain } from './CemeteryTerrain';
import { IronGate } from './IronGate';
import { DeadForest } from './DeadForest';
import { Tombstones } from './Tombstones';
import { Mausoleum } from './Mausoleum';
import { Motorcycle } from './Motorcycle';
import { Atmosphere } from './Atmosphere';
import { CameraRig } from './CameraRig';
import { PostEffects } from './PostEffects';
import { WallLantern } from './Lanterns';

// Preload all optimized GLBs immediately
Object.values(MODEL_PATHS).forEach((url) => useGLTF.preload(url));

interface ExperienceProps {
  profile: DeviceProfile;
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
}

/**
 * Weathered stone lantern posts spaced gracefully along the winding cemetery avenue,
 * visually drawing the eye forward through the midnight fog toward the mausoleum.
 */
function AvenueLanternPosts({ enableShadows }: { enableShadows: boolean }) {
  const posts = useMemo(() => {
    const specs: Array<{ u: number; side: number; flicker: number }> = [
      { u: 0.34, side: -1, flicker: 0.4 },
      { u: 0.50, side: 1, flicker: 1.8 },
      { u: 0.66, side: -1, flicker: 3.1 },
      { u: 0.80, side: 1, flicker: 4.5 },
    ];
    const p = new THREE.Vector3();
    const t = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3();

    return specs.map((spec, idx) => {
      ROAD_CURVE.getPointAt(spec.u, p);
      ROAD_CURVE.getTangentAt(spec.u, t).normalize();
      right.crossVectors(t, up).normalize();
      const x = p.x + right.x * (WORLD.roadWidth * 0.5 + 1.15) * spec.side;
      const z = p.z + right.z * (WORLD.roadWidth * 0.5 + 1.15) * spec.side;
      const y = getTerrainHeight(x, z);
      // Face lantern arm toward the road center
      const yaw = Math.atan2(-right.x * spec.side, -right.z * spec.side) + Math.PI;
      return { key: idx, x, y, z, yaw, flicker: spec.flicker };
    });
  }, []);

  return (
    <group name="avenue_lantern_posts">
      {posts.map((post) => (
        <group key={post.key} position={[post.x, post.y, post.z]} rotation={[0, post.yaw, 0]}>
          <mesh position={[0, 1.85, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
            <boxGeometry args={[0.42, 3.7, 0.42]} />
            <meshStandardMaterial color="#252c35" roughness={0.9} metalness={0.05} />
          </mesh>
          <mesh position={[0, 3.78, 0]}>
            <boxGeometry args={[0.56, 0.24, 0.56]} />
            <meshStandardMaterial color="#2d343e" roughness={0.86} />
          </mesh>
          <WallLantern
            position={[0, 3.15, -0.24]}
            rotation={[0, 0, 0]}
            scale={0.023}
            withLight
            lightIntensity={15}
            lightDistance={15}
            flickerOffset={post.flicker}
          />
        </group>
      ))}
    </group>
  );
}

export function Experience({ profile, scrollStateRef }: ExperienceProps) {
  const bikeWorldPoseRef = useRef({
    position: new THREE.Vector3(0, 0, 20),
    forward: new THREE.Vector3(0, 0, -1),
    right: new THREE.Vector3(1, 0, 0),
    bankAngle: 0,
    u: 0.045,
  });

  return (
    <>
      <color attach="background" args={[PALETTE.skyZenith]} />
      <fogExp2 attach="fog" args={[PALETTE.fogColor, 0.0155]} />

      {/* Subtle procedural IBL reflections so black café racer paint & chrome gleam in moonlight */}
      <Environment resolution={128} frames={1} environmentIntensity={0.42}>
        <Lightformer
          form="circle"
          intensity={3.2}
          color="#a8caf5"
          position={[0, 18, -40]}
          scale={18}
        />
        <Lightformer
          form="ring"
          intensity={0.9}
          color="#46648e"
          position={[0, 25, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={30}
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          color="#ff994f"
          position={[-12, 5, 0]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[10, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          color="#ff994f"
          position={[12, 5, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[10, 4, 1]}
        />
      </Environment>

      {/* Atmospheric midnight moonlight rig */}
      <hemisphereLight args={['#3b567e', '#11161e', 0.62]} />

      {/* Primary moon directional key light casting long dramatic gothic shadows */}
      <directionalLight
        position={[18, 42, -62]}
        intensity={1.95}
        color={PALETTE.moonLight}
        castShadow={profile.enableShadows}
        shadow-mapSize={[profile.shadowMapSize, profile.shadowMapSize]}
        shadow-camera-near={5}
        shadow-camera-far={220}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={65}
        shadow-camera-bottom={-65}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />

      {/* Soft cool rim fill from behind camera to keep dark ironwork & bike silhouette readable */}
      <directionalLight position={[-14, 16, 48]} intensity={0.45} color="#587aa8" />

      <MidnightSky />

      <Suspense fallback={null}>
        <CemeteryTerrain
          anisotropy={profile.anisotropy}
          enableShadows={profile.enableShadows}
        />
        <IronGate
          scrollStateRef={scrollStateRef}
          enableShadows={profile.enableShadows}
        />
        <DeadForest
          count={profile.treeCount}
          enableShadows={profile.enableShadows}
        />
        <Tombstones
          count={profile.tombstoneCount}
          enableShadows={profile.enableShadows}
        />
        <Mausoleum enableShadows={profile.enableShadows} />
        <AvenueLanternPosts enableShadows={profile.enableShadows} />
        <Motorcycle
          scrollStateRef={scrollStateRef}
          bikeWorldPoseRef={bikeWorldPoseRef}
          enableShadows={profile.enableShadows}
        />
      </Suspense>

      <Atmosphere
        fogCardCount={profile.fogCardCount}
        emberCount={profile.emberCount}
        dustCount={profile.dustCount}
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
