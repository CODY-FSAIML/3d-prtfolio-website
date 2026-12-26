import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getModelPath, TIMELINE, WORLD } from '../config/sceneConfig';
import { buildHingedIronGate } from '../utils/gateSplitter';
import { createGothicStoneTextures } from '../utils/proceduralTextures';
import { smoothstep } from '../utils/seededRandom';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { WallLantern } from './Lanterns';

interface IronGateProps {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  enableShadows: boolean;
  lowQuality: boolean;
}

export function IronGate({ scrollStateRef, enableShadows, lowQuality }: IronGateProps) {
  const { scene } = useGLTF(getModelPath('gate', lowQuality));
  const groupRef = useRef<THREE.Group>(null);
  const leftPivotRef = useRef<THREE.Group>(null);
  const rightPivotRef = useRef<THREE.Group>(null);

  const stoneTex = useMemo(() => createGothicStoneTextures(2, 4), []);
  const gateData = useMemo(() => buildHingedIronGate(scene, WORLD.gateWidth), [scene]);

  useEffect(() => {
    return () => {
      gateData.dispose();
      stoneTex.dispose();
    };
  }, [gateData, stoneTex]);

  const fenceBays = useMemo(() => {
    const bays: Array<{ x: number; key: string }> = [];
    const startOffset = WORLD.gatePillarOffset + 4.4;
    for (let i = 0; i < 6; i++) {
      const dist = startOffset + i * 6.8;
      bays.push({ x: -dist, key: `L_${i}` });
      bays.push({ x: dist, key: `R_${i}` });
    }
    return bays;
  }, []);

  const picketOffsets = useMemo(() => {
    const arr: number[] = [];
    for (let x = -2.85; x <= 2.86; x += 0.38) arr.push(x);
    return arr;
  }, []);

  useFrame(() => {
    const p = scrollStateRef.current.smoothProgress;
    // Lazy hide gate once deep into Chapters IV–VI
    if (groupRef.current) {
      groupRef.current.visible = p < 0.56;
    }
    if (p >= 0.56) return;

    const openT = smoothstep(TIMELINE.gateOpenStart, TIMELINE.gateOpenEnd, p);
    const maxAngle = 1.44;
    if (leftPivotRef.current) leftPivotRef.current.rotation.y = openT * maxAngle;
    if (rightPivotRef.current) rightPivotRef.current.rotation.y = -openT * maxAngle;
  });

  const pillarX = WORLD.gatePillarOffset;
  const pillarH = WORLD.gatePillarHeight;

  const StonePillar = ({ x, side }: { x: number; side: 'left' | 'right' }) => (
    <group position={[x, 0, WORLD.gateZ]} name={`gate_pillar_${side}`}>
      <mesh position={[0, 0.65, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
        <boxGeometry args={[2.1, 1.3, 2.1]} />
        <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} bumpMap={stoneTex.bumpMap} bumpScale={0.12} roughness={0.86} metalness={0.05} />
      </mesh>
      <mesh position={[0, pillarH * 0.5, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
        <boxGeometry args={[1.65, pillarH, 1.65]} />
        <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} bumpMap={stoneTex.bumpMap} bumpScale={0.14} roughness={0.88} metalness={0.05} />
      </mesh>
      <mesh position={[0, pillarH + 0.28, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
        <boxGeometry args={[2.15, 0.55, 2.15]} />
        <meshStandardMaterial color="#2a2c30" roughness={0.82} metalness={0.08} />
      </mesh>
      <mesh position={[0, pillarH + 0.72, 0]} castShadow={enableShadows}>
        <boxGeometry args={[1.75, 0.36, 1.75]} />
        <meshStandardMaterial color="#232529" roughness={0.84} />
      </mesh>
      <mesh position={[0, pillarH + 1.55, 0]} rotation={[0, Math.PI / 4, 0]} castShadow={enableShadows}>
        <coneGeometry args={[1.05, 1.35, 4]} />
        <meshStandardMaterial color="#282a2e" roughness={0.82} metalness={0.1} />
      </mesh>
      <WallLantern
        position={[0, 4.35, 0.85]}
        rotation={[0, Math.PI, 0]}
        scale={0.028}
        withLight={!lowQuality}
        lowQuality={lowQuality}
        lightIntensity={26}
        lightDistance={22}
        flickerOffset={side === 'left' ? 0.3 : 2.9}
      />
      <WallLantern
        position={[0, 4.35, -0.85]}
        rotation={[0, 0, 0]}
        scale={0.026}
        withLight={false}
        lowQuality={lowQuality}
        flickerOffset={side === 'left' ? 1.4 : 4.2}
      />
    </group>
  );

  return (
    <group ref={groupRef} name="colossal_iron_gate">
      <group ref={leftPivotRef} position={[gateData.leftHingeX, 0.06, WORLD.gateZ]}>
        <primitive object={gateData.leftLeaf} />
      </group>
      <group ref={rightPivotRef} position={[gateData.rightHingeX, 0.06, WORLD.gateZ]}>
        <primitive object={gateData.rightLeaf} />
      </group>

      <StonePillar x={-pillarX} side="left" />
      <StonePillar x={pillarX} side="right" />

      <mesh position={[0, pillarH + 0.15, WORLD.gateZ]} castShadow={enableShadows}>
        <torusGeometry args={[pillarX, 0.12, 8, 48, Math.PI]} />
        <meshStandardMaterial color="#1c1e22" metalness={0.86} roughness={0.44} />
      </mesh>

      {fenceBays.map((bay) => (
        <group key={bay.key} position={[bay.x, 0, WORLD.gateZ]}>
          <mesh position={[0, 0.72, 0]} receiveShadow={enableShadows} castShadow={enableShadows}>
            <boxGeometry args={[6.4, 1.5, 0.78]} />
            <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.9} metalness={0.04} />
          </mesh>
          <mesh position={[0, 2.0, 0]}>
            <boxGeometry args={[6.4, 0.1, 0.12]} />
            <meshStandardMaterial color="#1b1d21" metalness={0.84} roughness={0.46} />
          </mesh>
          <mesh position={[0, 4.15, 0]}>
            <boxGeometry args={[6.4, 0.12, 0.12]} />
            <meshStandardMaterial color="#1b1d21" metalness={0.84} roughness={0.46} />
          </mesh>
          {picketOffsets.map((px, idx) => (
            <mesh key={idx} position={[px, 3.05, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 3.2, 5]} />
              <meshStandardMaterial color="#1b1d21" metalness={0.85} roughness={0.42} />
            </mesh>
          ))}
          <mesh position={[bay.x < 0 ? -3.4 : 3.4, 2.25, 0]} castShadow={enableShadows} receiveShadow={enableShadows}>
            <boxGeometry args={[0.92, 4.6, 0.92]} />
            <meshStandardMaterial map={stoneTex.map} roughnessMap={stoneTex.roughnessMap} roughness={0.88} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
