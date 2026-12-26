import * as THREE from 'three';

export interface SplitGateResult {
  leftLeaf: THREE.Group;
  rightLeaf: THREE.Group;
  leftHingeX: number;
  rightHingeX: number;
  gateHeight: number;
  gateWidth: number;
  dispose: () => void;
}

/**
 * Splits a merged double-leaf wrought iron gate GLB cleanly down its vertical
 * center line (x = 0) into independent left and right hinged door leaf groups.
 *
 * Our GLB audit confirmed only 156 of 391,578 triangles cross x=0 (0.04%),
 * allowing a crisp, realistic inward-swinging gate animation without Blender.
 */
export function buildHingedIronGate(
  root: THREE.Object3D,
  targetWidth: number
): SplitGateResult {
  root.updateMatrixWorld(true);

  // Measure world bounds of the original gate hierarchy
  const rawBox = new THREE.Box3().setFromObject(root);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  const scaleFactor = targetWidth / rawSize.x;

  // Upgraded weathered wrought-iron PBR material (original GLB had roughness=0 & no textures)
  const ironMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#232830'),
    metalness: 0.86,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });

  const leftPositions: number[] = [];
  const leftNormals: number[] = [];
  const rightPositions: number[] = [];
  const rightNormals: number[] = [];

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const nA = new THREE.Vector3();
  const nB = new THREE.Vector3();
  const nC = new THREE.Vector3();
  const normalMat = new THREE.Matrix3();

  // First pass: split triangles into world-scaled coordinates relative to gate base-center
  const halfWidth = targetWidth * 0.5;

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const geom = obj.geometry as THREE.BufferGeometry;
    const pos = geom.getAttribute('position');
    if (!pos) return;
    const norm = geom.getAttribute('normal');
    const index = geom.getIndex();

    const matWorld = obj.matrixWorld;
    normalMat.getNormalMatrix(matWorld);

    const triCount = index ? Math.floor(index.count / 3) : Math.floor(pos.count / 3);

    const pushVertex = (
      arrPos: number[],
      arrNorm: number[],
      v: THREE.Vector3,
      n: THREE.Vector3,
      hingeOffsetX: number
    ) => {
      arrPos.push(v.x - hingeOffsetX, v.y, v.z);
      arrNorm.push(n.x, n.y, n.z);
    };

    for (let i = 0; i < triCount; i++) {
      const i0 = index ? index.getX(i * 3) : i * 3;
      const i1 = index ? index.getX(i * 3 + 1) : i * 3 + 1;
      const i2 = index ? index.getX(i * 3 + 2) : i * 3 + 2;

      vA.fromBufferAttribute(pos, i0).applyMatrix4(matWorld);
      vB.fromBufferAttribute(pos, i1).applyMatrix4(matWorld);
      vC.fromBufferAttribute(pos, i2).applyMatrix4(matWorld);

      // Recenter horizontally, ground bottom to y=0, and scale to target meters
      vA.set((vA.x - rawCenter.x) * scaleFactor, (vA.y - rawBox.min.y) * scaleFactor, (vA.z - rawCenter.z) * scaleFactor);
      vB.set((vB.x - rawCenter.x) * scaleFactor, (vB.y - rawBox.min.y) * scaleFactor, (vB.z - rawCenter.z) * scaleFactor);
      vC.set((vC.x - rawCenter.x) * scaleFactor, (vC.y - rawBox.min.y) * scaleFactor, (vC.z - rawCenter.z) * scaleFactor);

      if (norm) {
        nA.fromBufferAttribute(norm, i0).applyMatrix3(normalMat).normalize();
        nB.fromBufferAttribute(norm, i1).applyMatrix3(normalMat).normalize();
        nC.fromBufferAttribute(norm, i2).applyMatrix3(normalMat).normalize();
      } else {
        const e1 = vB.clone().sub(vA);
        const e2 = vC.clone().sub(vA);
        nA.copy(e1).cross(e2).normalize();
        nB.copy(nA);
        nC.copy(nA);
      }

      const centroidX = (vA.x + vB.x + vC.x) / 3;
      // Drop the tiny sliver of bridging lock/crossbar triangles right on the seam
      const span = Math.max(vA.x, vB.x, vC.x) - Math.min(vA.x, vB.x, vC.x);
      if (span > targetWidth * 0.12) continue;

      if (centroidX < 0) {
        // Left leaf pivot sits at -halfWidth
        pushVertex(leftPositions, leftNormals, vA, nA, -halfWidth);
        pushVertex(leftPositions, leftNormals, vB, nB, -halfWidth);
        pushVertex(leftPositions, leftNormals, vC, nC, -halfWidth);
      } else {
        // Right leaf pivot sits at +halfWidth
        pushVertex(rightPositions, rightNormals, vA, nA, halfWidth);
        pushVertex(rightPositions, rightNormals, vB, nB, halfWidth);
        pushVertex(rightPositions, rightNormals, vC, nC, halfWidth);
      }
    }
  });

  const makeLeafMesh = (positions: number[], normals: number[], name: string) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, ironMat);
    m.name = name;
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  const leftLeaf = new THREE.Group();
  leftLeaf.name = 'gate_left_leaf';
  const leftMesh = makeLeafMesh(leftPositions, leftNormals, 'gate_left_mesh');
  leftLeaf.add(leftMesh);

  const rightLeaf = new THREE.Group();
  rightLeaf.name = 'gate_right_leaf';
  const rightMesh = makeLeafMesh(rightPositions, rightNormals, 'gate_right_mesh');
  rightLeaf.add(rightMesh);

  return {
    leftLeaf,
    rightLeaf,
    leftHingeX: -halfWidth,
    rightHingeX: halfWidth,
    gateHeight: rawSize.y * scaleFactor,
    gateWidth: targetWidth,
    dispose: () => {
      leftMesh.geometry.dispose();
      rightMesh.geometry.dispose();
      ironMat.dispose();
    },
  };
}
