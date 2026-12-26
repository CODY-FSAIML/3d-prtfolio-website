import { useThree } from '@react-three/fiber';
import { MONUMENT_RANGES } from './monuments/monumentState';
import { frames, projectIds } from './inscriptionFrames';
import type { ScrollStateRef } from '../hooks/useScrollTimeline';
import { SpectralPngPlane } from './SpectralPngPlane';

// Metres in the landmark frame, then width and local yaw (radians).
type Layout = [x: number, y: number, width: number, yaw: number];
const parts = ['chapter', 'title', 'sub', 'desc', 'highlights'] as const;
const wide: Layout[] = [
  [-1.5,4.45,2.45,.03], [-1.5,3.34,7,-.03], [-1.5,2.2,5.8,.05],
  [-6.8,.25,5.85,.12], [-6.8,-1.77,3.55,.12],
];
const upright: Layout[] = [
  [0,5.05,2.5,.03], [0,4,5.35,-.03], [0,2.95,5.1,.03],
  [0,-1.42,5.65,.04], [0,-3,3.18,-.04],
];
const identity = ['name','tagline','role','statement'] as const;
const forest = [
  ['title', 11, 6.5, -39, -.46, .132, .141, .146, .152],
  ['backend', 11, 4, -39, -.46, .152, .159, .173, .183],
  ['ai', -3, 4.2, -51, .47, .185, .198, .207, .217],
  ['cloud', -17, 3.8, -52, 1.4, .23, .242, .255, .265],
] as const;
const finale = ['chapter','name','tagline','role','sub','bio','eng','disc','creat','invite'] as const;
const ending: Layout[] = [
  [0,8,16,0], [0,5.25,20,0], [0,2.5,14,.03], [0,.15,16,-.04], [0,-2,19,0],
  [-8,3,13,.12], [8,5.6,12,-.12], [8,2,12,-.1], [8,-1,12,-.1], [0,-4.5,16,0],
];
const endingStack: Layout[] = [
  [0,8,13,0], [0,5,14,0], [0,2,13,0], [0,-1,13,0], [0,-4,14,0],
  [0,8,12,0], [0,3,12,.04], [0,-.5,12,0], [0,-4,12,-.04], [0,-7.5,12,0],
];

export function WorldPngTypography({ scrollStateRef }: {
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
}) {
  // Recompose on viewport resize only. The planes never read the live camera.
  const aspect = useThree(state => state.size.width / state.size.height);
  const narrow = aspect < 1.15;
  const fit = Math.min(1, aspect / (narrow ? .46 : 1.75));
  return (
    <group name="world_png_typography">
      <group position={[0, 2, -25]}>
        {identity.map((part,i) => (
          <SpectralPngPlane key={part} assetKey={`ch01-${part}`}
            position={[0,[6.6,4,2.45,.65][i],i*.34]}
            rotation={[0,.055-i*.03,0]}
            width={(narrow ? [8.5,8,8,8] : [15,11,12,11])[i]*fit}
            range={[0,.051+i*.005,.072+i*.006,.107,.123]}
            scrollStateRef={scrollStateRef} />
        ))}
      </group>
      {forest.map(([part,x,y,z,yaw,start,full,hold,end]) => (
        <SpectralPngPlane key={part} assetKey={`ch02-${part}`}
          position={[x,y,z]} rotation={[0,yaw,0]} width={(narrow ? 7.05 : 13)*fit}
          range={[start-.065,start,full,hold,end]} scrollStateRef={scrollStateRef} />
      ))}
      {projectIds.map(id => {
        const r = MONUMENT_RANGES[id];
        const { origin, yaw, scale } = frames[id];
        return (
          <group key={id} position={origin} rotation={[0,yaw,0]} scale={scale}>
            {parts.map((part, i) => {
              const [x,y,w,angle] = (narrow ? upright : wide)[i];
              const offsetX = narrow ? 0 : -1.5 + (x + 1.5) * fit;
              const belowRoutes = narrow && id === 'gridlock' && i > 2;
              return <SpectralPngPlane key={part} assetKey={`${id}-${part}`}
                position={[offsetX, y - (belowRoutes ? .64 : 0), i > 2 ? -1.2 : -.4]}
                rotation={[0,angle,0]} width={w*fit}
                range={[r.awaken-.08,r.title+i*.002,r.exploreStart-(4-i)*.002,r.exploreEnd,r.exploreEnd+.014]}
                scrollStateRef={scrollStateRef} />;
            })}
          </group>
        );
      })}
      <group position={[.5,9.5,-263]} rotation={[0,.05,0]}>
        {finale.map((part,i) => {
          const [x,y,w,angle] = (narrow ? endingStack : ending)[i];
          return <SpectralPngPlane key={part} assetKey={`ch07-${part}`}
            position={[x*fit,y,0]} rotation={[0,angle,0]} width={w*fit}
            range={i < 5 ? [.715+i*.004,.888,.898,.911,.916] : [.715+i*.004,.916,.925,.937,.943]}
            scrollStateRef={scrollStateRef} />;
        })}
      </group>
    </group>
  );
}
