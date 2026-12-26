import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getModelPath, PALETTE, ROAD_CURVE, ROAD_LENGTH, TIMELINE } from '../config/sceneConfig';
import { createGlowDiscTexture, createSoftSmokeTexture } from '../utils/proceduralTextures';
import { damp, smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { PhantomRider } from './PhantomRider';

interface MotorcycleProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  bikeWorldPoseRef: React.MutableRefObject<{
    position: THREE.Vector3;
    forward: THREE.Vector3;
    right: THREE.Vector3;
    bankAngle: number;
    u: number;
  }>;
  enableShadows: boolean;
  enableHeadlightShadow: boolean;
  lowQuality: boolean;
}

/**
 * Upgraded Hero Riderless Café Racer:
 * - Removed oversized rectangular glow plane; replaced with a flush, curved billet-aluminum
 *   tail-light bezel housing a slender crimson LED strip matching Back_Seat geometry exactly,
 *   plus a soft radial glow halo and tight crimson pointLight kissing the rear fender.
 * - Restrained supernatural exhaust smoke & ember wisp trail.
 * - True axle-centered wheel rotation tied to scroll arc-length (reversible!).
 * - Refined neutral-white headlight beam piercing midnight ash fog.
 */
export function Motorcycle({
  scrollStateRef,
  bikeWorldPoseRef,
  enableShadows,
  enableHeadlightShadow,
  lowQuality,
}: MotorcycleProps) {
  const { scene } = useGLTF(getModelPath('motorcycle', lowQuality));
  const rootRef = useRef<THREE.Group>(null);
  const leanRef = useRef<THREE.Group>(null);
  const headlightRef = useRef<THREE.SpotLight>(null);
  const headlightTarget = useMemo(() => new THREE.Object3D(), []);
  const headlightMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const tailMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const tailHaloRef = useRef<THREE.SpriteMaterial | null>(null);
  const tailLightRef = useRef<THREE.PointLight>(null);
  const coneMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const smokeTrailRef = useRef<THREE.Points>(null);
  const emberTrailRef = useRef<THREE.Points>(null);

  const prevURef = useRef<number>(TIMELINE.bikeStartU);
  const wheelAngleRef = useRef(0);
  const currentBankRef = useRef(0);

  const smokeTex = useMemo(() => createSoftSmokeTexture(), []);
  const tailHaloTex = useMemo(
    () => createGlowDiscTexture('rgba(255, 58, 66, 0.72)', 'rgba(175, 18, 28, 0)'),
    []
  );
  const emberTex = useMemo(
    () => createGlowDiscTexture('rgba(255, 185, 120, 0.95)', 'rgba(180, 42, 24, 0)'),
    []
  );
  const contactShadowTex = useMemo(
    () => createGlowDiscTexture('rgba(0, 0, 0, 0.72)', 'rgba(0, 0, 0, 0)'),
    []
  );

  // Build motorcycle rig with true axle pivots & exact tail-seat anchor measurement
  const rig = useMemo(() => {
    const wrapper = new THREE.Group();
    const cloned = scene.clone(true);
    cloned.updateMatrixWorld(true);

    let frontTireCenter = new THREE.Vector3(0, -0.265, -1.055);
    let rearTireCenter = new THREE.Vector3(0, -0.265, 1.013);
    let tireRadius = 0.51;
    let tailAnchor = new THREE.Vector3(-0.026, 0.373, 1.117);

    const fullBox = new THREE.Box3().setFromObject(cloned);
    const baseMinY = fullBox.min.y;

    const allMeshes: THREE.Mesh[] = [];
    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      allMeshes.push(obj);
      const b = new THREE.Box3().setFromObject(obj);
      const c = new THREE.Vector3();
      const s = new THREE.Vector3();
      b.getCenter(c);
      b.getSize(s);

      const matName =
        (Array.isArray(obj.material) ? obj.material[0]?.name : obj.material?.name) || '';

      if (matName === 'Tire_2' || obj.name.includes('Tire_2')) {
        frontTireCenter = c.clone();
        tireRadius = Math.max(s.y, s.z) * 0.5;
      }
      if (matName === 'Tire_1' || obj.name.includes('Tire_1')) {
        rearTireCenter = c.clone();
      }
      if (obj.name.includes('Back_Seat')) {
        tailAnchor.set(c.x, c.y + 0.015, b.max.z - 0.01);
      }
    });

    // Share cloned PBR materials by source material instance (108 meshes -> 10 shared materials!)
    const materialCache = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    let foundLampMat: THREE.MeshStandardMaterial | null = null;
    for (const m of allMeshes) {
      m.castShadow = enableShadows;
      m.receiveShadow = enableShadows;
      const src = Array.isArray(m.material) ? m.material[0] : m.material;
      if (src instanceof THREE.MeshStandardMaterial) {
        let clonedMat = materialCache.get(src);
        if (!clonedMat) {
          clonedMat = src.clone();
          const nm = clonedMat.name || '';
          if (nm === 'Front_Lamp') {
            clonedMat.emissive = new THREE.Color(PALETTE.headlight);
            clonedMat.emissiveIntensity = 0;
            clonedMat.toneMapped = false;
            foundLampMat = clonedMat;
          } else if (nm === 'Glossy_Black' || nm === 'Bike_Tank') {
            clonedMat.color = new THREE.Color('#0c0d10');
            clonedMat.roughness = 0.14;
            clonedMat.metalness = 0.78;
          } else if (nm === 'Chrome') {
            clonedMat.color = new THREE.Color('#b8bdc4');
            clonedMat.metalness = 0.96;
            clonedMat.roughness = 0.16;
          } else if (nm === 'SoftBlack' || nm === 'Bike_Seat') {
            clonedMat.color = new THREE.Color('#131417');
            clonedMat.roughness = 0.64;
            clonedMat.metalness = 0.16;
          } else if (nm === 'Tire_1' || nm === 'Tire_2') {
            clonedMat.color = new THREE.Color('#18191c');
            clonedMat.roughness = 0.74;
            clonedMat.metalness = 0.05;
          } else if (nm === 'SpeedoMeter') {
            clonedMat.emissive = new THREE.Color('#c98f4d');
            clonedMat.emissiveIntensity = 1.25;
            clonedMat.toneMapped = false;
          }
          materialCache.set(src, clonedMat);
        }
        m.material = clonedMat;
      }
    }

    const frontWheelPivot = new THREE.Group();
    frontWheelPivot.name = 'front_wheel_pivot';
    frontWheelPivot.position.copy(frontTireCenter);

    const rearWheelPivot = new THREE.Group();
    rearWheelPivot.name = 'rear_wheel_pivot';
    rearWheelPivot.position.copy(rearTireCenter);

    const frontWheelMeshes: THREE.Mesh[] = [];
    const rearWheelMeshes: THREE.Mesh[] = [];
    const tmpCenter = new THREE.Vector3();
    const tmpSize = new THREE.Vector3();
    const tmpBox = new THREE.Box3();

    for (const m of allMeshes) {
      tmpBox.setFromObject(m);
      tmpBox.getCenter(tmpCenter);
      tmpBox.getSize(tmpSize);
      const matName =
        (Array.isArray(m.material) ? m.material[0]?.name : m.material?.name) || '';
      const isTire = matName === 'Tire_1' || matName === 'Tire_2';

      const dFront = Math.hypot(tmpCenter.y - frontTireCenter.y, tmpCenter.z - frontTireCenter.z);
      const dRear = Math.hypot(tmpCenter.y - rearTireCenter.y, tmpCenter.z - rearTireCenter.z);

      const fitsInsideWheel = Math.max(tmpSize.y, tmpSize.z) < 0.75 || isTire;
      const thinX = tmpSize.x < 0.34;
      if (fitsInsideWheel && thinX) {
        if (matName === 'Tire_2' || (dFront < 0.41 && Math.abs(tmpCenter.x - frontTireCenter.x) < 0.16 && !/Tank|Seat|Lamp|Speedo/i.test(m.name))) {
          frontWheelMeshes.push(m);
        } else if (matName === 'Tire_1' || (dRear < 0.42 && Math.abs(tmpCenter.x - rearTireCenter.x) < 0.18 && !/Tank|Seat|Lamp|Speedo/i.test(m.name))) {
          rearWheelMeshes.push(m);
        }
      }
    }

    wrapper.add(cloned);
    wrapper.add(frontWheelPivot);
    wrapper.add(rearWheelPivot);
    wrapper.updateMatrixWorld(true);

    frontWheelMeshes.forEach((m) => frontWheelPivot.attach(m));
    rearWheelMeshes.forEach((m) => rearWheelPivot.attach(m));

    const bikeScale = 0.88;
    const liftY = -baseMinY * bikeScale - 0.01;
    wrapper.position.y = liftY;
    wrapper.scale.setScalar(bikeScale);

    // Exact world-local tail bezel position matching the scaled Back_Seat rear curve
    const scaledTailPos = new THREE.Vector3(
      tailAnchor.x * bikeScale,
      tailAnchor.y * bikeScale + liftY,
      tailAnchor.z * bikeScale
    );

    return {
      wrapper,
      frontWheelPivot,
      rearWheelPivot,
      frontLampMat: foundLampMat,
      tireRadius: tireRadius * bikeScale,
      scaledTailPos,
    };
  }, [scene, enableShadows]);

  // Subtle volumetric headlight beam cone shader (neutral pale ivory-ash, zero electric blue)
  const beamShaderMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uIntensity: { value: 0 },
        uColor: { value: new THREE.Color('#dfe3e8') },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uIntensity;
        uniform vec3 uColor;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          float lenFade = pow(clamp(vUv.y, 0.0, 1.0), 1.75) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
          float edge = abs(dot(normalize(vNormalView), normalize(vViewPos)));
          float softEdge = pow(edge, 1.9);
          float alpha = lenFade * softEdge * 0.21 * uIntensity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });
  }, []);

  // Local exhaust smoke & supernatural ember wisp trail pools
  const trailData = useMemo(() => {
    const sCount = 18;
    const sPos = new Float32Array(sCount * 3);
    const eCount = 16;
    const ePos = new Float32Array(eCount * 3);
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    return { sGeo, sCount, eGeo, eCount };
  }, []);

  useEffect(() => {
    headlightMatRef.current = rig.frontLampMat;
    coneMatRef.current = beamShaderMat;
    if (headlightRef.current) headlightRef.current.target = headlightTarget;
    return () => {
      beamShaderMat.dispose();
      trailData.sGeo.dispose();
      trailData.eGeo.dispose();
    };
  }, [rig, beamShaderMat, headlightTarget, smokeTex, tailHaloTex, emberTex, trailData]);

  const _pos = useMemo(() => new THREE.Vector3(), []);
  const _tan = useMemo(() => new THREE.Vector3(), []);
  const _tanAhead = useMemo(() => new THREE.Vector3(), []);
  const _up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const _right = useMemo(() => new THREE.Vector3(), []);
  const _lookTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    const state = scrollStateRef.current;
    const t = clock.getElapsedTime();

    // Smooth opening ignition sequence
    const intro = state.introProgress;
    let lightPower = 1;
    if (intro < 0.85) {
      const ramp = smoothstep(0.24, 0.58, intro);
      const flicker =
        intro > 0.28 && intro < 0.42
          ? 0.3 + 0.7 * Math.abs(Math.sin((intro - 0.28) * 80))
          : 1.0;
      lightPower = ramp * flicker;
    }

    const u = THREE.MathUtils.lerp(
      TIMELINE.bikeStartU,
      TIMELINE.bikeEndU,
      state.smoothProgress
    );

    ROAD_CURVE.getPointAt(u, _pos);
    ROAD_CURVE.getTangentAt(u, _tan).normalize();

    const uAhead = Math.min(1, u + 0.02);
    ROAD_CURVE.getTangentAt(uAhead, _tanAhead).normalize();

    const turnCross = _tan.x * _tanAhead.z - _tan.z * _tanAhead.x;
    const speedMag = Math.min(1.8, Math.abs(state.velocity) * 32 + 0.25);
    const targetBank = THREE.MathUtils.clamp(turnCross * 2.2 * speedMag, -0.24, 0.24);
    currentBankRef.current = damp(currentBankRef.current, targetBank, 5.5, clampedDt);

    const du = u - prevURef.current;
    prevURef.current = u;
    const distDelta = du * ROAD_LENGTH;
    wheelAngleRef.current -= distDelta / Math.max(0.2, rig.tireRadius);
    rig.frontWheelPivot.rotation.x = wheelAngleRef.current;
    rig.rearWheelPivot.rotation.x = wheelAngleRef.current;

    if (rootRef.current) {
      rootRef.current.position.set(_pos.x, _pos.y + 0.056, _pos.z);
      _lookTarget.copy(_pos).sub(_tan);
      rootRef.current.lookAt(_lookTarget.x, _pos.y + 0.056, _lookTarget.z);
    }

    if (leanRef.current) {
      leanRef.current.position.y = Math.sin(t * 28) * 0.0018;
      leanRef.current.rotation.z = currentBankRef.current;
    }

    if (headlightRef.current) headlightRef.current.intensity = 185 * lightPower;
    if (headlightMatRef.current) headlightMatRef.current.emissiveIntensity = 4.0 * lightPower;
    if (coneMatRef.current) coneMatRef.current.uniforms.uIntensity.value = lightPower;
    if (tailMatRef.current) tailMatRef.current.color.setRGB(3.1 * lightPower, 0.14 * lightPower, 0.2 * lightPower);
    if (tailHaloRef.current) tailHaloRef.current.opacity = 0.42 * lightPower;
    if (tailLightRef.current) tailLightRef.current.intensity = 6.2 * lightPower;

    // Restrained drifting smoke & crimson ember exhaust trail curling aft (+Z)
    if (smokeTrailRef.current) {
      const attr = smokeTrailRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < trailData.sCount; i++) {
        const life = ((t * 0.65 + i / trailData.sCount) % 1);
        const driftZ = 0.72 + life * (2.2 + speedMag * 1.4);
        const driftY = 0.34 + life * 0.42 + Math.sin(t * 2.1 + i) * 0.06;
        const driftX = (i % 2 === 0 ? 0.16 : -0.16) + Math.sin(t * 1.7 + i * 1.3) * (0.08 + life * 0.24);
        attr.setXYZ(i, driftX, driftY, driftZ);
      }
      attr.needsUpdate = true;
    }
    if (emberTrailRef.current) {
      const attr = emberTrailRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < trailData.eCount; i++) {
        const life = ((t * 1.05 + i / trailData.eCount) % 1);
        const driftZ = 0.92 + life * (2.6 + speedMag * 1.8);
        const driftY = 0.42 + life * 0.68 + Math.cos(t * 3.1 + i) * 0.08;
        const driftX = Math.sin(t * 2.8 + i * 2.1) * (0.12 + life * 0.28);
        attr.setXYZ(i, driftX, driftY, driftZ);
      }
      attr.needsUpdate = true;
    }

    _right.crossVectors(_tan, _up).normalize();
    bikeWorldPoseRef.current.position.copy(_pos);
    bikeWorldPoseRef.current.forward.copy(_tan);
    bikeWorldPoseRef.current.right.copy(_right);
    bikeWorldPoseRef.current.bankAngle = currentBankRef.current;
    bikeWorldPoseRef.current.u = u;
  });

  const tx = rig.scaledTailPos.x;
  const ty = rig.scaledTailPos.y;
  const tz = rig.scaledTailPos.z;

  return (
    <group ref={rootRef} name="cafe_racer_hero">
      <group ref={leanRef}>
        <primitive object={rig.wrapper} />

        {/* Flush machined tail-light housing nested directly against rear cowl */}
        <mesh position={[tx, ty, tz - 0.008]}>
          <boxGeometry args={[0.175, 0.036, 0.024]} />
          <meshStandardMaterial color="#101114" metalness={0.88} roughness={0.28} />
        </mesh>
        {/* Realistic slender crimson LED slit (no oversized flat rectangle!) */}
        <mesh position={[tx, ty, tz + 0.004]}>
          <boxGeometry args={[0.145, 0.019, 0.012]} />
          <meshBasicMaterial
            ref={tailMatRef}
            color={[3.1, 0.14, 0.2]}
            toneMapped={false}
          />
        </mesh>
        {/* Soft radial crimson lens halo (organic falloff, zero rectangular edges) */}
        <sprite position={[tx, ty, tz + 0.03]} scale={[0.42, 0.22, 1]}>
          <spriteMaterial
            ref={tailHaloRef}
            map={tailHaloTex}
            color={PALETTE.taillight}
            transparent
            opacity={0.42}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        {/* Subtle short-range crimson reflection kissing rear tire & wet cobbles */}
        <pointLight
          ref={tailLightRef}
          position={[tx, ty - 0.06, tz + 0.34]}
          color={PALETTE.taillight}
          intensity={6.2}
          distance={5.6}
          decay={2.0}
        />

        {/* Crisp grounded contact shadow decal under tires (eliminates costly 2nd shadow map!) */}
        <mesh position={[-0.02, 0.012, 0.0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <planeGeometry args={[1.38, 3.05]} />
          <meshBasicMaterial
            map={contactShadowTex}
            transparent
            opacity={0.78}
            depthWrite={false}
          />
        </mesh>

        {/* Neutral pale halogen headlight spotlight projecting forward (-Z) */}
        <primitive object={headlightTarget} position={[0, 0.12, -26]} />
        <spotLight
          ref={headlightRef}
          position={[-0.03, 1.18, -0.82]}
          color={PALETTE.headlight}
          intensity={185}
          distance={60}
          angle={0.42}
          penumbra={0.68}
          decay={1.3}
          castShadow={enableHeadlightShadow}
          shadow-mapSize={[512, 512]}
          shadow-bias={-0.0005}
        />

        {/* The Phantom Rider — supernatural smoke manifestation above the seat */}
        <PhantomRider scrollStateRef={scrollStateRef} lowQuality={lowQuality} />

        {/* Restrained volumetric beam cone */}
        <mesh
          position={[-0.03, 0.92, -9.2]}
          rotation={[-Math.PI / 2 - 0.045, 0, 0]}
          material={beamShaderMat}
          frustumCulled={false}
        >
          <coneGeometry args={[3.3, 16.8, 22, 1, true]} />
        </mesh>

        {/* Restrained exhaust smoke & ember wisps */}
        <points ref={smokeTrailRef} geometry={trailData.sGeo} frustumCulled={false}>
          <pointsMaterial
            map={smokeTex}
            color="#8e949d"
            size={0.85}
            sizeAttenuation
            transparent
            opacity={0.22}
            depthWrite={false}
          />
        </points>
        <points ref={emberTrailRef} geometry={trailData.eGeo} frustumCulled={false}>
          <pointsMaterial
            map={emberTex}
            color="#d96a3a"
            size={0.11}
            sizeAttenuation
            transparent
            opacity={0.62}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>

        {/* Subtle pale silver-ash rim backlight separating black paint from dark mist */}
        <pointLight
          position={[0.7, 1.85, 1.4]}
          color="#a8b0bd"
          intensity={6.5}
          distance={6.2}
          decay={2}
        />
      </group>
    </group>
  );
}
