import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createPostProcessingPipeline, type PostProcessingRig } from '../../three/postProcessing';
import { buildProceduralCity, type ProceduralCityRig } from '../../three/proceduralCity';
import {
  INITIAL_CHOREOGRAPHY_TARGET,
  setupScrollChoreography,
  type ScrollChoreographyTarget,
} from '../../three/scrollChoreography';

interface UrbanCityCanvasProps {
  fogHex: string;
  accentHex: string;
  fogDensityMultiplier: number;
  reducedMotion: boolean;
  onWebglUnavailable: () => void;
}

const _lookAtTarget = new THREE.Vector3();

function detectSoftwareGl(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) {
      return { supported: false, isSoftwareGl: true };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export default function UrbanCityCanvas({
  fogHex,
  accentHex,
  fogDensityMultiplier,
  reducedMotion,
  onWebglUnavailable,
}: UrbanCityCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cityRigRef = useRef<ProceduralCityRig | null>(null);
  const atmosphereRef = useRef({ fogHex, accentHex, fogDensityMultiplier });
  const reducedMotionRef = useRef(reducedMotion);

  atmosphereRef.current = { fogHex, accentHex, fogDensityMultiplier };
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    if (cityRigRef.current) {
      cityRigRef.current.setAtmosphereTheme(fogHex, accentHex, fogDensityMultiplier);
    }
  }, [fogHex, accentHex, fogDensityMultiplier]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const { supported, isSoftwareGl } = detectSoftwareGl();
    if (!supported) {
      onWebglUnavailable();
      return;
    }

    const isMobile = window.innerWidth < 768;
    const maxDpr = isSoftwareGl ? 1 : isMobile ? 1.5 : 2;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, maxDpr);
    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      onWebglUnavailable();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 220);

    // Procedural RoomEnvironment PMREM for realistic facade & beacon reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const cityRig = buildProceduralCity(scene, renderer, isSoftwareGl, isMobile);
    cityRig.setAtmosphereTheme(
      atmosphereRef.current.fogHex,
      atmosphereRef.current.accentHex,
      atmosphereRef.current.fogDensityMultiplier,
    );
    cityRigRef.current = cityRig;

    // EffectComposer + UnrealBloomPass + OutputPass on GPU
    let postRig: PostProcessingRig | null = null;
    if (!isSoftwareGl) {
      postRig = createPostProcessingPipeline(
        renderer,
        scene,
        camera,
        width,
        height,
        pixelRatio,
      );
      renderer.compile(scene, camera);
    }

    // GSAP ScrollTrigger target state
    const choreographyTarget: ScrollChoreographyTarget = {
      ...INITIAL_CHOREOGRAPHY_TARGET,
    };
    const currentState: ScrollChoreographyTarget = {
      ...INITIAL_CHOREOGRAPHY_TARGET,
    };
    const cleanupScroll = setupScrollChoreography(
      choreographyTarget,
      reducedMotionRef.current,
    );

    // Subtle pointer parallax target
    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotionRef.current) return;
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!mount) return;
      const nextW = mount.clientWidth || window.innerWidth;
      const nextH = mount.clientHeight || window.innerHeight;
      const nextMobile = window.innerWidth < 768;
      const nextPr = Math.min(
        window.devicePixelRatio || 1,
        isSoftwareGl ? 1 : nextMobile ? 1.5 : 2,
      );

      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(nextPr);
      renderer.setSize(nextW, nextH);
      if (postRig) {
        postRig.setSize(nextW, nextH, nextPr);
      }
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const motionEnabled = !reducedMotionRef.current;

      // Frame-rate independent exponential damping toward GSAP ScrollTrigger target
      const dampLambda = motionEnabled ? 4.5 : 100;
      currentState.cityRotationY = THREE.MathUtils.damp(
        currentState.cityRotationY,
        choreographyTarget.cityRotationY + (motionEnabled ? pointerX * 0.08 : 0),
        dampLambda,
        delta,
      );
      currentState.cityTiltX = THREE.MathUtils.damp(
        currentState.cityTiltX,
        choreographyTarget.cityTiltX + (motionEnabled ? pointerY * 0.03 : 0),
        dampLambda,
        delta,
      );
      currentState.cameraPosX = THREE.MathUtils.damp(
        currentState.cameraPosX,
        choreographyTarget.cameraPosX + (motionEnabled ? pointerX * 1.1 : 0),
        dampLambda,
        delta,
      );
      currentState.cameraPosY = THREE.MathUtils.damp(
        currentState.cameraPosY,
        choreographyTarget.cameraPosY - (motionEnabled ? pointerY * 0.55 : 0),
        dampLambda,
        delta,
      );
      currentState.cameraPosZ = THREE.MathUtils.damp(
        currentState.cameraPosZ,
        choreographyTarget.cameraPosZ,
        dampLambda,
        delta,
      );
      currentState.lookAtX = THREE.MathUtils.damp(
        currentState.lookAtX,
        choreographyTarget.lookAtX,
        dampLambda,
        delta,
      );
      currentState.lookAtY = THREE.MathUtils.damp(
        currentState.lookAtY,
        choreographyTarget.lookAtY,
        dampLambda,
        delta,
      );
      currentState.lookAtZ = THREE.MathUtils.damp(
        currentState.lookAtZ,
        choreographyTarget.lookAtZ,
        dampLambda,
        delta,
      );
      currentState.bloomStrength = THREE.MathUtils.damp(
        currentState.bloomStrength,
        choreographyTarget.bloomStrength,
        dampLambda,
        delta,
      );

      cityRig.cityGroup.rotation.y =
        currentState.cityRotationY + (motionEnabled ? Math.sin(elapsed * 0.12) * 0.04 : 0);
      cityRig.cityGroup.rotation.x = currentState.cityTiltX;

      camera.position.set(
        currentState.cameraPosX,
        currentState.cameraPosY,
        currentState.cameraPosZ,
      );
      _lookAtTarget.set(
        currentState.lookAtX,
        currentState.lookAtY,
        currentState.lookAtZ,
      );
      camera.lookAt(_lookAtTarget);

      if (postRig) {
        postRig.bloomPass.strength = currentState.bloomStrength;
      }

      cityRig.updateAnimation(elapsed, delta, motionEnabled);

      if (!contextLost) {
        if (postRig && !isSoftwareGl) {
          postRig.composer.render();
        } else {
          renderer.render(scene, camera);
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      cleanupScroll();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      cityRigRef.current = null;
      cityRig.dispose();
      postRig?.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [onWebglUnavailable]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
