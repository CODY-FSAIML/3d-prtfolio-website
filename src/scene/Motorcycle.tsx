import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MODEL_PATHS, PALETTE, ROAD_CURVE, ROAD_LENGTH, TIMELINE } from '../config/sceneConfig';
import { damp, smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';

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
}

/**
 * Hero riderless black café racer motorcycle.
 *
 * Key technical features verified against our GLB audit:
 * - Forward direction in native GLB is -Z (Front_Lamp at z=-0.82, Back_Seat at z=+0.93).
 * - Front & Rear wheels are grouped cleanly into pivot nodes around their exact
 *   axle centers so both wheels spin accurately with scroll arc-length distance.
 * - Headlight beam + volumetric cone + crimson taillight bar flicker alive during
 *   the opening sequence and stay illuminated throughout the ride.
 * - Smooth banking angle derived from curve curvature & scroll velocity.
 */
export function Motorcycle({
  scrollStateRef,
  bikeWorldPoseRef,
  enableShadows,
}: MotorcycleProps) {
  const { scene } = useGLTF(MODEL_PATHS.motorcycle);
  const rootRef = useRef<THREE.Group>(null);
  const leanRef = useRef<THREE.Group>(null);
  const headlightRef = useRef<THREE.SpotLight>(null);
  const headlightTarget = useMemo(() => new THREE.Object3D(), []);
  const headlightMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const tailMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const tailLightRef = useRef<THREE.PointLight>(null);
  const coneMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const brakeGlowRef = useRef<THREE.Mesh>(null);

  const prevURef = useRef<number>(TIMELINE.bikeStartU);
  const wheelAngleRef = useRef(0);
  const currentBankRef = useRef(0);

  // Build motorcycle rig with true axle-centered wheel pivot groups
  const rig = useMemo(() => {
    const wrapper = new THREE.Group();
    const cloned = scene.clone(true);
    cloned.updateMatrixWorld(true);

    // Measure native front & rear tire world centers
    let frontTireCenter = new THREE.Vector3(0, -0.265, -1.055);
    let rearTireCenter = new THREE.Vector3(0, -0.265, 1.013);
    let tireRadius = 0.51;
    let baseMinY = -0.82;

    const fullBox = new THREE.Box3().setFromObject(cloned);
    baseMinY = fullBox.min.y;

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
    });

    // Upgrade PBR materials for cinematic midnight specular highlights
    let foundLampMat: THREE.MeshStandardMaterial | null = null;
    for (const m of allMeshes) {
      m.castShadow = enableShadows;
      m.receiveShadow = enableShadows;
      const src = Array.isArray(m.material) ? m.material[0] : m.material;
      if (src instanceof THREE.MeshStandardMaterial) {
        const clonedMat = src.clone();
        const nm = clonedMat.name || '';
        if (nm === 'Front_Lamp') {
          clonedMat.emissive = new THREE.Color('#e8f1ff');
          clonedMat.emissiveIntensity = 0;
          clonedMat.toneMapped = false;
          foundLampMat = clonedMat;
        } else if (nm === 'Glossy_Black' || nm === 'Bike_Tank') {
          clonedMat.color = new THREE.Color('#0c0f15');
          clonedMat.roughness = 0.16;
          clonedMat.metalness = 0.72;
        } else if (nm === 'Chrome') {
          clonedMat.color = new THREE.Color('#b6c2d2');
          clonedMat.metalness = 0.96;
          clonedMat.roughness = 0.16;
        } else if (nm === 'SoftBlack' || nm === 'Bike_Seat') {
          clonedMat.color = new THREE.Color('#13161b');
          clonedMat.roughness = 0.62;
          clonedMat.metalness = 0.18;
        } else if (nm === 'Tire_1' || nm === 'Tire_2') {
          clonedMat.color = new THREE.Color('#1a1d22');
          clonedMat.roughness = 0.72;
          clonedMat.metalness = 0.06;
        } else if (nm === 'SpeedoMeter') {
          clonedMat.emissive = new THREE.Color('#4d85b8');
          clonedMat.emissiveIntensity = 1.4;
          clonedMat.toneMapped = false;
        }
        m.material = clonedMat;
      }
    }

    // Group strictly concentric wheel parts (tires + rims/spokes/hubs) for smooth spinning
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

      // Only spin clearly concentric wheel/spoke/disc parts so forks & fenders stay locked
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

    // Add cloned body first so world matrices stay valid while re-parenting wheel meshes
    wrapper.add(cloned);
    wrapper.add(frontWheelPivot);
    wrapper.add(rearWheelPivot);
    wrapper.updateMatrixWorld(true);

    frontWheelMeshes.forEach((m) => frontWheelPivot.attach(m));
    rearWheelMeshes.forEach((m) => rearWheelPivot.attach(m));

    // Lift so tires touch road plane exactly (scale bike to sleek 0.88 real-world café racer)
    const bikeScale = 0.88;
    wrapper.position.y = -baseMinY * bikeScale - 0.012;
    wrapper.scale.setScalar(bikeScale);

    return {
      wrapper,
      frontWheelPivot,
      rearWheelPivot,
      frontLampMat: foundLampMat,
      tireRadius: tireRadius * bikeScale,
      bikeScale,
    };
  }, [scene, enableShadows]);

  useEffect(() => {
    headlightMatRef.current = rig.frontLampMat;
  }, [rig]);

  // Subtle volumetric headlight beam shader material (additive soft fading cone)
  const beamShaderMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uIntensity: { value: 0 },
        uColor: { value: new THREE.Color('#dceaff') },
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
          // vUv.y = 1 near headlight lens, 0 far out ahead
          float lenFade = pow(clamp(vUv.y, 0.0, 1.0), 1.65) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
          float edge = abs(dot(normalize(vNormalView), normalize(vViewPos)));
          float softEdge = pow(edge, 1.75);
          float alpha = lenFade * softEdge * 0.24 * uIntensity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });
  }, []);

  useEffect(() => {
    coneMatRef.current = beamShaderMat;
    return () => {
      beamShaderMat.dispose();
    };
  }, [beamShaderMat]);

  // Reusable vectors (zero GC allocations inside useFrame)
  const _pos = useMemo(() => new THREE.Vector3(), []);
  const _tan = useMemo(() => new THREE.Vector3(), []);
  const _tanAhead = useMemo(() => new THREE.Vector3(), []);
  const _up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const _right = useMemo(() => new THREE.Vector3(), []);
  const _lookTarget = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (headlightRef.current) {
      headlightRef.current.target = headlightTarget;
    }
  }, [headlightTarget]);

  useFrame(({ clock }, dt) => {
    const state = scrollStateRef.current;
    const t = clock.getElapsedTime();

    // Opening flicker-on sequence for headlight & crimson taillight
    const intro = state.introProgress;
    let lightPower = 1;
    if (intro < 0.85) {
      const ramp = smoothstep(0.28, 0.62, intro);
      // Realistic brief dual-flicker ignition beat
      const flicker =
        intro > 0.32 && intro < 0.44
          ? 0.25 + 0.75 * Math.abs(Math.sin((intro - 0.32) * 85))
          : 1.0;
      lightPower = ramp * flicker;
    }

    // Update motorcycle curve position u from smoothed scroll progress
    const u = THREE.MathUtils.lerp(
      TIMELINE.bikeStartU,
      TIMELINE.bikeEndU,
      state.smoothProgress
    );

    ROAD_CURVE.getPointAt(u, _pos);
    ROAD_CURVE.getTangentAt(u, _tan).normalize();

    const uAhead = Math.min(1, u + 0.025);
    ROAD_CURVE.getTangentAt(uAhead, _tanAhead).normalize();

    // Curvature-driven subtle banking into corners (signed cross product Y)
    const turnCross = _tan.x * _tanAhead.z - _tan.z * _tanAhead.x;
    const speedFactor = Math.min(1.5, Math.abs(state.velocity) * 28 + 0.35);
    const targetBank = THREE.MathUtils.clamp(turnCross * 1.9 * speedFactor, -0.22, 0.22);
    currentBankRef.current = damp(currentBankRef.current, targetBank, 5.5, dt);

    // Wheel spin strictly coupled to arc-length traveled along curve (reversible!)
    const du = u - prevURef.current;
    prevURef.current = u;
    const distDelta = du * ROAD_LENGTH;
    // Negative X rotation rolls top of wheel forward toward -Z
    wheelAngleRef.current -= distDelta / Math.max(0.2, rig.tireRadius);
    rig.frontWheelPivot.rotation.x = wheelAngleRef.current;
    rig.rearWheelPivot.rotation.x = wheelAngleRef.current;

    // Orient motorcycle root (native front is -Z, so look opposite tangent)
    if (rootRef.current) {
      // Tiny lift onto road crown surface (+0.052m)
      rootRef.current.position.set(_pos.x, _pos.y + 0.052, _pos.z);
      _lookTarget.copy(_pos).sub(_tan);
      rootRef.current.lookAt(_lookTarget.x, _pos.y + 0.052, _lookTarget.z);
    }

    // Subtle engine idle breathing vibration + lean/banking
    if (leanRef.current) {
      const idleHum = Math.sin(t * 28) * 0.0022;
      leanRef.current.position.y = idleHum;
      leanRef.current.rotation.z = currentBankRef.current;
    }

    // Apply light ignition power
    if (headlightRef.current) {
      headlightRef.current.intensity = 165 * lightPower;
    }
    if (headlightMatRef.current) {
      headlightMatRef.current.emissiveIntensity = 4.2 * lightPower;
    }
    if (coneMatRef.current) {
      coneMatRef.current.uniforms.uIntensity.value = lightPower;
    }
    if (tailMatRef.current) {
      tailMatRef.current.color.setRGB(3.6 * lightPower, 0.14 * lightPower, 0.2 * lightPower);
    }
    if (tailLightRef.current) {
      tailLightRef.current.intensity = 14 * lightPower;
    }
    if (brakeGlowRef.current) {
      const mat = brakeGlowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.28 * lightPower;
    }

    // Share live motorcycle pose with CameraRig (zero React state updates)
    _right.crossVectors(_tan, _up).normalize();
    bikeWorldPoseRef.current.position.copy(_pos);
    bikeWorldPoseRef.current.forward.copy(_tan);
    bikeWorldPoseRef.current.right.copy(_right);
    bikeWorldPoseRef.current.bankAngle = currentBankRef.current;
    bikeWorldPoseRef.current.u = u;
  });

  return (
    <group ref={rootRef} name="cafe_racer_hero">
      <group ref={leanRef}>
        <primitive object={rig.wrapper} />

        {/* Sleek recessed crimson café-racer taillight bar behind rear seat hump */}
        <mesh position={[-0.024, 1.06, 0.99]}>
          <boxGeometry args={[0.24, 0.042, 0.045]} />
          <meshBasicMaterial
            ref={tailMatRef}
            color={[3.6, 0.14, 0.2]}
            toneMapped={false}
          />
        </mesh>
        {/* Soft crimson atmospheric halo behind taillight */}
        <mesh ref={brakeGlowRef} position={[-0.024, 1.06, 1.04]}>
          <planeGeometry args={[0.72, 0.26]} />
          <meshBasicMaterial
            color={PALETTE.taillight}
            transparent
            opacity={0.28}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        {/* Crimson light casting onto rear fender & wet road */}
        <pointLight
          ref={tailLightRef}
          position={[-0.024, 1.02, 1.38]}
          color={PALETTE.taillight}
          intensity={14}
          distance={9.5}
          decay={1.9}
        />

        {/* Real xenon headlight spotlight projecting far forward along -Z */}
        <primitive object={headlightTarget} position={[0, 0.15, -24]} />
        <spotLight
          ref={headlightRef}
          position={[-0.03, 1.18, -0.82]}
          color={PALETTE.headlight}
          intensity={165}
          distance={54}
          angle={0.44}
          penumbra={0.68}
          decay={1.35}
          castShadow={enableShadows}
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0005}
        />

        {/* Volumetric additive headlight beam cone piercing the midnight fog */}
        <mesh
          position={[-0.03, 0.92, -8.9]}
          rotation={[-Math.PI / 2 - 0.045, 0, 0]}
          material={beamShaderMat}
          frustumCulled={false}
        >
          <coneGeometry args={[3.4, 16.2, 24, 1, true]} />
        </mesh>

        {/* Subtle cold rim glow behind bike wheels so black café racer reads crisply */}
        <pointLight
          position={[0.6, 1.9, 1.6]}
          color="#9abcf0"
          intensity={8}
          distance={6.5}
          decay={2}
        />
      </group>
    </group>
  );
}
