import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export interface PostProcessingRig {
  composer: EffectComposer;
  renderPass: RenderPass;
  bloomPass: UnrealBloomPass;
  outputPass: OutputPass;
  setSize: (width: number, height: number, pixelRatio: number) => void;
  dispose: () => void;
}

export function createPostProcessingPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  pixelRatio: number,
): PostProcessingRig {
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);

  const renderTarget = new THREE.WebGLRenderTarget(
    Math.floor(safeWidth * pixelRatio),
    Math.floor(safeHeight * pixelRatio),
    {
      type: THREE.HalfFloatType,
      samples: 4,
    },
  );

  const composer = new EffectComposer(renderer, renderTarget);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(safeWidth, safeHeight);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Subtle architectural bloom calibrated to accentuate emissive beacons and road veins
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(safeWidth, safeHeight),
    0.45, // strength
    0.52, // radius
    0.82, // threshold
  );
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return {
    composer,
    renderPass,
    bloomPass,
    outputPass,
    setSize(nextW: number, nextH: number, nextPr: number) {
      const w = Math.max(1, nextW);
      const h = Math.max(1, nextH);
      composer.setPixelRatio(nextPr);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    },
    dispose() {
      bloomPass.dispose();
      renderTarget.dispose();
      composer.dispose();
    },
  };
}
