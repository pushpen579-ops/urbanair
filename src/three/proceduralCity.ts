import * as THREE from 'three';

export interface ProceduralCityRig {
  cityGroup: THREE.Group;
  fog: THREE.FogExp2;
  rimLight: THREE.DirectionalLight;
  beaconLight: THREE.PointLight;
  beaconMaterial: THREE.MeshStandardMaterial;
  arteryMaterial: THREE.MeshStandardMaterial;
  particles: THREE.Points;
  particlePositions: Float32Array;
  particleSpeeds: Float32Array;
  updateAnimation: (elapsed: number, delta: number, motionEnabled: boolean) => void;
  setAtmosphereTheme: (fogHex: string, accentHex: string, fogDensityMultiplier: number) => void;
  dispose: () => void;
}

function createGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070a0d';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(54, 214, 197, 0.14)';
    ctx.lineWidth = 1;
    const step = 32;
    for (let i = 0; i <= 512; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(163, 255, 95, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 510, 510);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(16, 16);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(242, 245, 242, 1)');
    grad.addColorStop(0.35, 'rgba(54, 214, 197, 0.55)');
    grad.addColorStop(1, 'rgba(8, 11, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Builds a stylized fictional urban skyline.
 * Never represents an accurate geographical model of any selected location.
 */
export function buildProceduralCity(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  isMobile: boolean,
): ProceduralCityRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const baseFogHex = '#080B0E';
  const baseFogDensity = 0.0175;
  const fog = new THREE.FogExp2(baseFogHex, baseFogDensity);
  scene.background = new THREE.Color(baseFogHex);
  scene.fog = fog;

  // 3-Point Atmospheric Lighting Rig
  const hemiLight = new THREE.HemisphereLight('#36D6C5', '#0B1014', 0.65);
  hemiLight.position.set(0, 45, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#E8F1EE', 1.35);
  keyLight.position.set(24, 34, 18);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 95;
    const d = 32;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#36D6C5', 1.85);
  rimLight.position.set(-28, 16, -26);
  scene.add(rimLight);

  const cityGroup = new THREE.Group();
  cityGroup.name = 'StylizedProceduralSkyline';
  scene.add(cityGroup);

  // Ground terrain plane extending into horizon fog
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const gridTexture = track(createGridTexture(maxAniso));
  const groundGeo = track(new THREE.PlaneGeometry(240, 240));
  const groundMat = track(
    new THREE.MeshStandardMaterial({
      color: '#0D1318',
      map: gridTexture,
      roughness: 0.88,
      metalness: 0.18,
    }),
  );
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = 0;
  groundMesh.receiveShadow = !isSoftwareGl;
  cityGroup.add(groundMesh);

  // Shared PBR Materials with distinct roughness/metalness contrast
  const towerBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: '#141D24',
      roughness: 0.72,
      metalness: 0.32,
    }),
  );

  const glassFacadeMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1B2A33',
      roughness: 0.24,
      metalness: 0.88,
    }),
  );

  const beaconMaterial = track(
    new THREE.MeshStandardMaterial({
      color: '#36D6C5',
      emissive: new THREE.Color('#36D6C5'),
      emissiveIntensity: 2.2,
      roughness: 0.3,
      metalness: 0.4,
    }),
  );

  const arteryMaterial = track(
    new THREE.MeshStandardMaterial({
      color: '#A3FF5F',
      emissive: new THREE.Color('#A3FF5F'),
      emissiveIntensity: 1.45,
      roughness: 0.4,
      metalness: 0.2,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  // Composite Central Observatory Spire (5-part grounded architectural assembly)
  const spireGroup = new THREE.Group();
  spireGroup.position.set(0, 0, 0);

  const podiumGeo = track(new THREE.BoxGeometry(5.6, 1.4, 5.6));
  const podium = new THREE.Mesh(podiumGeo, towerBodyMat);
  podium.position.y = 0.7;
  podium.castShadow = !isSoftwareGl;
  podium.receiveShadow = !isSoftwareGl;
  spireGroup.add(podium);

  const shaftGeo = track(new THREE.BoxGeometry(3.4, 14.5, 3.4));
  const shaft = new THREE.Mesh(shaftGeo, glassFacadeMat);
  shaft.position.y = 1.4 + 7.25;
  shaft.castShadow = !isSoftwareGl;
  shaft.receiveShadow = !isSoftwareGl;
  spireGroup.add(shaft);

  const setbackGeo = track(new THREE.BoxGeometry(2.1, 5.2, 2.1));
  const setback = new THREE.Mesh(setbackGeo, towerBodyMat);
  setback.position.y = 15.9 + 2.6;
  setback.castShadow = !isSoftwareGl;
  spireGroup.add(setback);

  const crownRingGeo = track(new THREE.TorusGeometry(1.45, 0.11, 12, 32));
  const crownRing = new THREE.Mesh(crownRingGeo, beaconMaterial);
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.y = 21.1;
  spireGroup.add(crownRing);

  const antennaGeo = track(new THREE.CylinderGeometry(0.06, 0.14, 4.2, 10));
  const antenna = new THREE.Mesh(antennaGeo, glassFacadeMat);
  antenna.position.y = 21.1 + 2.1;
  spireGroup.add(antenna);

  const beaconLight = new THREE.PointLight('#36D6C5', 8, 28, 1.8);
  beaconLight.position.set(0, 21.5, 0);
  spireGroup.add(beaconLight);

  cityGroup.add(spireGroup);

  // Instanced Urban District Towers + Rooftop Emissive Strips
  const rand = seededRandom(4207);
  const blockCount = 96;
  const boxGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const crownStripGeo = track(new THREE.BoxGeometry(1, 0.16, 1));

  const towerInstanced = new THREE.InstancedMesh(boxGeo, towerBodyMat, blockCount);
  towerInstanced.castShadow = !isSoftwareGl;
  towerInstanced.receiveShadow = !isSoftwareGl;

  const crownInstanced = new THREE.InstancedMesh(crownStripGeo, beaconMaterial, blockCount);

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  let placed = 0;

  for (let ix = -5; ix <= 5 && placed < blockCount; ix += 1) {
    for (let iz = -5; iz <= 5 && placed < blockCount; iz += 1) {
      // Leave central plaza + cross avenues open
      if (Math.abs(ix) <= 1 && Math.abs(iz) <= 1) continue;
      if (ix === 0 || iz === 0) continue;

      const x = ix * 4.4 + (rand() - 0.5) * 0.85;
      const z = iz * 4.4 + (rand() - 0.5) * 0.85;
      const distFromCenter = Math.hypot(x, z);

      const width = 1.6 + rand() * 1.6;
      const depth = 1.6 + rand() * 1.6;
      const heightFalloff = Math.max(0.28, 1 - distFromCenter / 42);
      const height = (2.4 + rand() * 14.5) * heightFalloff;

      dummy.position.set(x, height / 2, z);
      dummy.scale.set(width, height, depth);
      dummy.rotation.set(0, (Math.floor(rand() * 4) * Math.PI) / 2, 0);
      dummy.updateMatrix();
      towerInstanced.setMatrixAt(placed, dummy.matrix);

      const shade = 0.85 + rand() * 0.35;
      colorTmp.setRGB(0.08 * shade, 0.12 * shade, 0.15 * shade);
      towerInstanced.setColorAt(placed, colorTmp);

      // Subtle glowing rooftop trim on ~45% of towers for UnrealBloomPass
      const hasCrown = rand() > 0.55;
      dummy.position.set(x, hasCrown ? height + 0.08 : -20, z);
      dummy.scale.set(hasCrown ? width * 0.82 : 0.001, 1, hasCrown ? depth * 0.82 : 0.001);
      dummy.updateMatrix();
      crownInstanced.setMatrixAt(placed, dummy.matrix);

      placed += 1;
    }
  }

  towerInstanced.count = placed;
  towerInstanced.instanceMatrix.needsUpdate = true;
  if (towerInstanced.instanceColor) towerInstanced.instanceColor.needsUpdate = true;
  towerInstanced.computeBoundingSphere();
  cityGroup.add(towerInstanced);

  crownInstanced.count = placed;
  crownInstanced.instanceMatrix.needsUpdate = true;
  crownInstanced.computeBoundingSphere();
  cityGroup.add(crownInstanced);

  // Glowing Urban Arteries (roads offset by 0.02 above ground)
  const arteryGeoX = track(new THREE.BoxGeometry(64, 0.03, 0.18));
  const arteryGeoZ = track(new THREE.BoxGeometry(0.18, 0.03, 64));

  for (const offset of [-1.8, 1.8]) {
    const roadX = new THREE.Mesh(arteryGeoX, arteryMaterial);
    roadX.position.set(0, 0.025, offset);
    cityGroup.add(roadX);

    const roadZ = new THREE.Mesh(arteryGeoZ, arteryMaterial);
    roadZ.position.set(offset, 0.025, 0);
    cityGroup.add(roadZ);
  }

  // Atmospheric Suspended Particulate Drift
  const particleCount = isSoftwareGl ? 140 : isMobile ? 220 : 480;
  const particlePositions = new Float32Array(particleCount * 3);
  const particleSpeeds = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i += 1) {
    particlePositions[i * 3] = (rand() - 0.5) * 60;
    particlePositions[i * 3 + 1] = 0.6 + rand() * 24;
    particlePositions[i * 3 + 2] = (rand() - 0.5) * 60;
    particleSpeeds[i] = 0.25 + rand() * 0.65;
  }

  const particleGeo = track(new THREE.BufferGeometry());
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleTex = track(createParticleTexture());
  const particleMat = track(
    new THREE.PointsMaterial({
      size: 0.38,
      map: particleTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: '#36D6C5',
    }),
  );
  const particles = new THREE.Points(particleGeo, particleMat);
  cityGroup.add(particles);

  const targetFogColor = new THREE.Color(baseFogHex);
  const targetAccentColor = new THREE.Color('#36D6C5');
  let targetFogDensity = baseFogDensity;

  return {
    cityGroup,
    fog,
    rimLight,
    beaconLight,
    beaconMaterial,
    arteryMaterial,
    particles,
    particlePositions,
    particleSpeeds,
    setAtmosphereTheme(fogHex: string, accentHex: string, fogDensityMultiplier: number) {
      targetFogColor.set(fogHex);
      targetAccentColor.set(accentHex);
      targetFogDensity = baseFogDensity * fogDensityMultiplier;
    },
    updateAnimation(elapsed: number, delta: number, motionEnabled: boolean) {
      // Smoothly interpolate atmospheric fog & lighting colors
      const lerpAlpha = 1 - Math.exp(-3.0 * delta);
      fog.color.lerp(targetFogColor, lerpAlpha);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(targetFogColor, lerpAlpha);
      }
      fog.density = THREE.MathUtils.lerp(fog.density, targetFogDensity, lerpAlpha);
      rimLight.color.lerp(targetAccentColor, lerpAlpha);
      beaconLight.color.lerp(targetAccentColor, lerpAlpha);
      beaconMaterial.emissive.lerp(targetAccentColor, lerpAlpha);
      beaconMaterial.color.lerp(targetAccentColor, lerpAlpha);
      particleMat.color.lerp(targetAccentColor, lerpAlpha);

      if (!motionEnabled) return;

      // Subtle atmospheric beacon & artery pulse
      beaconMaterial.emissiveIntensity = 1.9 + Math.sin(elapsed * 1.4) * 0.35;
      arteryMaterial.emissiveIntensity = 1.25 + Math.sin(elapsed * 0.9 + 1.2) * 0.2;
      crownRing.rotation.z = elapsed * 0.35;

      // Gentle upward/horizontal particulate drift
      const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i += 1) {
        const idx = i * 3;
        const spd = particleSpeeds[i];
        particlePositions[idx] += Math.sin(elapsed * 0.3 + i) * delta * 0.18 * spd;
        particlePositions[idx + 1] += delta * 0.22 * spd;
        if (particlePositions[idx + 1] > 25) {
          particlePositions[idx + 1] = 0.6;
        }
      }
      posAttr.needsUpdate = true;
    },
    dispose() {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
