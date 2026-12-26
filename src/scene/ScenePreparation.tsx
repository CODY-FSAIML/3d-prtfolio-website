import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';

const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
const idle = () => new Promise<void>(resolve => {
  if (window.requestIdleCallback) window.requestIdleCallback(() => resolve(), { timeout: 80 });
  else requestAnimationFrame(() => resolve());
});

export function ScenePreparation({ onProgress, scrollStateRef }: {
  onProgress: (percent: number) => void;
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
}) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let stopped = false;
    const loader = new THREE.TextureLoader(new THREE.LoadingManager());
    const planes: {
      url: string;
      range: number[];
      map: THREE.IUniform<THREE.Texture | null>;
    }[] = [];

    scene.traverse(node => {
      const { inscription, range } = node.userData;
      if (node instanceof THREE.Mesh && inscription) {
        planes.push({ url: inscription, range, map: node.material.uniforms.uMap });
      }
    });

    // One owned texture per inscription, shared across visits. The fixed set of
    // 38 planes costs under 20 MiB including mipmaps. Never clone model maps.
    async function upload(plane: typeof planes[number]) {
      const { url, map } = plane;
      for (let attempt = 0; attempt < 2 && !stopped; attempt++) {
        let texture: THREE.Texture | undefined;
        try {
          texture = await loader.loadAsync(url);
          await (texture.image as HTMLImageElement).decode?.();
          await idle();
          if (stopped) return texture.dispose();
          texture.colorSpace = THREE.SRGBColorSpace;
          gl.initTexture(texture);
          map.value = texture;
          return;
        } catch (error) {
          texture?.dispose();
          if (attempt) console.warn('Inscription unavailable', url, error);
        }
      }
    }

    async function prepare() {
      await nextFrame();
      if (stopped) return;
      onProgress(40);
      // Compile hidden chapters with the actual fixed light slots and fog.
      try {
        if (gl.compileAsync) await gl.compileAsync(scene, camera);
        else gl.compile(scene, camera);
      } catch (error) {
        console.warn('Shader warmup unavailable', error);
      }
      if (stopped) return;
      // Some drivers defer shader validation and buffer uploads until a draw.
      // Use the existing framebuffer under the loader, without moving the camera.
      onProgress(65);
      await nextFrame();
      if (stopped) return;
      const scissor = gl.getScissor(new THREE.Vector4());
      const test = gl.getScissorTest();
      const hidden: THREE.Object3D[] = [];
      const culled: THREE.Object3D[] = [];
      try {
        scene.traverse(node => {
          if (!node.visible && !(node instanceof THREE.Light)) hidden.push(node);
          if (node.frustumCulled) culled.push(node);
        });
        hidden.forEach(node => node.visible = true);
        culled.forEach(node => node.frustumCulled = false);
        gl.setScissor(0, 0, 2, 2);
        gl.setScissorTest(true);
        gl.render(scene, camera);
      } catch (error) {
        console.warn('First draw warmup unavailable', error);
      } finally {
        hidden.forEach(node => node.visible = false);
        culled.forEach(node => node.frustumCulled = true);
        gl.setScissor(scissor);
        gl.setScissorTest(test);
      }
      onProgress(75);
      const opening = planes.filter(p => p.range[0] === 0);
      for (const [i, plane] of opening.entries()) {
        await upload(plane);
        if (stopped) return;
        onProgress(75 + Math.floor(24 * (i + 1) / opening.length));
      }
      await nextFrame();
      if (stopped) return;
      onProgress(100);

      const queue = planes.filter(p => p.range[0] > 0);
      // Reprioritize after chapter jumps. Only one decode/upload is in flight.
      while (!stopped && queue.length) {
        await idle();
        if (stopped) return;
        const p = scrollStateRef.current.smoothProgress;
        const distance = ({ range }: typeof planes[number]) =>
          Math.max(0, range[1] - p, p - range[4]);
        queue.sort((a, b) => distance(a) - distance(b));
        await upload(queue.shift()!);
      }
    }
    void prepare();
    return () => {
      stopped = true;
      for (const { map } of planes) {
        map.value?.dispose();
        map.value = null;
      }
    };
  }, [gl, scene, camera, onProgress, scrollStateRef]);
  return null;
}
