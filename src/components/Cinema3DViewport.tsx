import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SCREEN_SPECS } from '../data/cinemaData';
import type { Movie, ScreenId, ScreenSpec, Seat } from '../types/cinema';
import { computeSeatWorldX } from '../utils/cinemaEngine';

interface Cinema3DViewportProps {
  screenId: ScreenId;
  movie: Movie;
  seats: Seat[];
  activeSeatId: string;
  selectedSeatIds: string[];
  recenterSignal: number;
  onFocusSeat: (seatId: string) => void;
}

const _lookDir = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _color = new THREE.Color();

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createCarpetTextures(isVip: boolean): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  cctx.fillStyle = isVip ? '#0a1226' : '#080f20';
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    for (let x = 0; x < size; x += 3) {
      const n = ((Math.sin(x * 0.75 + y * 1.15) + 1) * 0.5) * 16;
      const v = Math.floor(10 + n);
      cctx.fillStyle = isVip
        ? `rgb(${v}, ${v + 8}, ${v + 24})`
        : `rgb(${v - 2}, ${v + 5}, ${v + 18})`;
      cctx.fillRect(x, y, 2, 2);
      const bv = Math.floor(108 + n * 2.8);
      bctx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
      bctx.fillRect(x, y, 2, 2);
    }
  }

  // Subtle woven diamond cinema motif in ice cyan / cobalt blue
  cctx.strokeStyle = isVip ? 'rgba(59, 130, 246, 0.14)' : 'rgba(56, 189, 248, 0.09)';
  cctx.lineWidth = 1;
  cctx.beginPath();
  cctx.moveTo(0, 0);
  cctx.lineTo(size, size);
  cctx.moveTo(size, 0);
  cctx.lineTo(0, size);
  cctx.stroke();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(12, 14);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(12, 14);

  return { map, bumpMap };
}

function createUpholsteryBumpTexture(isLeather: boolean): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (isLeather) {
    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        const val = 115 + Math.floor(((Math.sin(x * 1.7) * Math.cos(y * 1.9) + 1) * 0.5) * 26);
        ctx.fillStyle = `rgb(${val},${val},${val})`;
        ctx.fillRect(x, y, 3, 3);
      }
    }
    ctx.strokeStyle = '#4a4a4a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size / 2, 0);
    ctx.lineTo(size, size / 2);
    ctx.lineTo(size / 2, size);
    ctx.closePath();
    ctx.stroke();
  } else {
    for (let y = 0; y < size; y += 2) {
      const val = y % 4 === 0 ? 142 : 112;
      ctx.fillStyle = `rgb(${val},${val},${val})`;
      ctx.fillRect(0, y, size, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createVolumetricBeamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0x93c5fd) },
      uOpacity: { value: 0.045 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vViewNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vViewNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vViewNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float ndotv = abs(dot(normalize(vViewNormal), viewDir));
        float edgeFade = pow(ndotv, 2.4);
        float nearBooth = smoothstep(1.0, 0.72, vUv.y);
        float nearScreen = smoothstep(0.08, 0.55, vUv.y);
        float alpha = uOpacity * edgeFade * nearBooth * nearScreen;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

function drawFilmFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  movie: Movie,
  spec: ScreenSpec,
): { r: number; g: number; b: number; pulse: number } {
  const { motif, accent } = movie.posterTheme;
  ctx.clearRect(0, 0, width, height);

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  if (motif === 'monolith' || motif === 'horizon') {
    grad.addColorStop(0, '#050B18');
    grad.addColorStop(0.55, '#0E234B');
    grad.addColorStop(1, '#060B19');
  } else if (motif === 'noir' || motif === 'apex') {
    grad.addColorStop(0, '#070A16');
    grad.addColorStop(0.55, '#2A1026');
    grad.addColorStop(1, '#060B19');
  } else if (motif === 'abyss') {
    grad.addColorStop(0, '#050E1E');
    grad.addColorStop(0.6, '#0E2E4A');
    grad.addColorStop(1, '#040914');
  } else {
    grad.addColorStop(0, '#070D1D');
    grad.addColorStop(0.6, '#13274D');
    grad.addColorStop(1, '#060B19');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const cx = width * (0.5 + Math.sin(t * 0.28) * 0.08);
  const cy = height * (0.42 + Math.cos(t * 0.22) * 0.03);
  const radial = ctx.createRadialGradient(cx, cy, 8, cx, cy, width * 0.38);
  if (motif === 'noir' || motif === 'apex') {
    radial.addColorStop(0, 'rgba(186, 230, 253, 0.92)');
    radial.addColorStop(0.28, 'rgba(225, 29, 72, 0.45)');
    radial.addColorStop(1, 'rgba(6, 11, 25, 0)');
  } else if (motif === 'abyss') {
    radial.addColorStop(0, 'rgba(224, 242, 254, 0.92)');
    radial.addColorStop(0.32, 'rgba(56, 189, 248, 0.42)');
    radial.addColorStop(1, 'rgba(5, 14, 30, 0)');
  } else {
    radial.addColorStop(0, 'rgba(224, 242, 254, 0.94)');
    radial.addColorStop(0.28, 'rgba(56, 189, 248, 0.48)');
    radial.addColorStop(1, 'rgba(6, 11, 25, 0)');
  }
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  if (motif === 'monolith' || motif === 'horizon') {
    ctx.fillStyle = '#060A14';
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 24) {
      const y = height * 0.72 + Math.sin(x * 0.012 + t * 0.35) * 14;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#050811';
    const mx = width * 0.5 + Math.sin(t * 0.15) * 14;
    ctx.fillRect(mx - 28, height * 0.24, 56, height * 0.52);
    ctx.fillRect(mx - 64, height * 0.36, 22, height * 0.4);
    ctx.fillRect(mx + 42, height * 0.33, 24, height * 0.43);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.fillRect(mx - 28, height * 0.24, 2.5, height * 0.52);
  } else if (motif === 'apex') {
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.76)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i++) {
      const offset = ((t * 140 + i * 95) % (width + 180)) - 90;
      const y = height * (0.48 + (i % 4) * 0.08);
      ctx.beginPath();
      ctx.moveTo(offset, y);
      ctx.lineTo(offset + 110, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#070B16';
    ctx.fillRect(0, height * 0.74, width, height * 0.26);
  } else if (motif === 'noir') {
    ctx.fillStyle = '#050914';
    ctx.fillRect(0, 0, width * 0.16, height);
    ctx.fillRect(width * 0.84, 0, width * 0.16, height);
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.28)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 36; i++) {
      const rx = (i * 53 + t * 90) % width;
      const ry = (i * 41 + t * 240) % height;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 18);
      ctx.stroke();
    }
  } else if (motif === 'abyss') {
    ctx.save();
    ctx.translate(width * 0.34, height * 0.48);
    ctx.rotate(Math.sin(t * 0.45) * 0.12 + 0.18);
    const beam = ctx.createLinearGradient(0, 0, 260, 0);
    beam.addColorStop(0, 'rgba(125, 211, 252, 0.72)');
    beam.addColorStop(1, 'rgba(125, 211, 252, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(280, -64);
    ctx.lineTo(280, 64);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    const cone = ctx.createLinearGradient(width * 0.5, 0, width * 0.5, height);
    cone.addColorStop(0, 'rgba(226, 232, 240, 0.58)');
    cone.addColorStop(1, 'rgba(56, 189, 248, 0.08)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(width * 0.46, 0);
    ctx.lineTo(width * 0.72, height);
    ctx.lineTo(width * 0.28, height);
    ctx.lineTo(width * 0.54, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle acoustic micro-perforation cinema screen grain
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let y = 0; y < height; y += 6) {
    ctx.fillRect(0, y, width, 1);
  }

  ctx.fillStyle = 'rgba(244, 244, 245, 0.9)';
  ctx.font = '600 18px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(movie.title.toUpperCase(), width / 2, height * 0.86);

  ctx.fillStyle = accent;
  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillText(
    `${spec.screenNumber.toUpperCase()} · ${spec.name} — EMPORIUM MALL LAHORE`,
    width / 2,
    height * 0.92,
  );

  const pulse = 0.88 + 0.14 * Math.sin(t * 1.9);
  if (motif === 'noir' || motif === 'apex') return { r: 0.72, g: 0.56, b: 0.86, pulse };
  if (motif === 'abyss') return { r: 0.35, g: 0.78, b: 0.98, pulse };
  return { r: 0.42, g: 0.74, b: 0.98, pulse };
}

/**
 * Generates a concave cylindrical-arc cinema screen facing +Z toward the auditorium.
 */
function createCylindricalScreenGeometry(
  arcWidth: number,
  height: number,
  arcAngleRad: number,
  segments = 48,
): THREE.BufferGeometry {
  const radius = arcWidth / arcAngleRad;
  const geo = new THREE.PlaneGeometry(arcWidth, height, segments, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const u = x / (arcWidth / 2); // -1..1
    const theta = u * (arcAngleRad / 2);
    const curvedX = radius * Math.sin(theta);
    // Center sits deeper (-Z), side wings curve smoothly forward (+Z) wrapping the hall
    const curvedZ = radius * (1 - Math.cos(theta)) - radius * (1 - Math.cos(arcAngleRad / 2));
    pos.setX(i, curvedX);
    pos.setZ(i, curvedZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function createContouredBackrestGeometry(width: number, height: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const r = 0.06;
  shape.moveTo(-hw + r, 0);
  shape.lineTo(hw - r, 0);
  shape.quadraticCurveTo(hw, 0, hw, r);
  shape.lineTo(hw * 0.92, height - r);
  shape.quadraticCurveTo(hw * 0.9, height, hw * 0.78, height);
  shape.lineTo(-hw * 0.78, height);
  shape.quadraticCurveTo(-hw * 0.9, height, -hw * 0.92, height - r);
  shape.lineTo(-hw, r);
  shape.quadraticCurveTo(-hw, 0, -hw + r, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createBeveledCushionGeometry(width: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hd = depth / 2;
  const r = 0.05;
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();
  return geo;
}

export const Cinema3DViewport: React.FC<Cinema3DViewportProps> = ({
  screenId,
  movie,
  seats,
  activeSeatId,
  selectedSeatIds,
  recenterSignal,
  onFocusSeat,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const seatsRef = useRef(seats);
  const activeSeatIdRef = useRef(activeSeatId);
  const selectedSeatIdsRef = useRef(selectedSeatIds);
  const movieRef = useRef(movie);
  const onFocusSeatRef = useRef(onFocusSeat);

  seatsRef.current = seats;
  activeSeatIdRef.current = activeSeatId;
  selectedSeatIdsRef.current = selectedSeatIds;
  movieRef.current = movie;
  onFocusSeatRef.current = onFocusSeat;

  // Imperative 800ms cubic-ease camera glide + head-look state
  const headLookRef = useRef({ yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0 });
  const cameraGlideRef = useRef({
    active: false,
    startMs: 0,
    durationMs: 800,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    targetSeatId: '',
  });
  const seatColorsDirtyRef = useRef(true);

  useEffect(() => {
    seatColorsDirtyRef.current = true;
  }, [activeSeatId, selectedSeatIds, seats]);

  useEffect(() => {
    headLookRef.current.targetYaw = 0;
    headLookRef.current.targetPitch = 0;
  }, [recenterSignal, activeSeatId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const spec: ScreenSpec = SCREEN_SPECS[screenId];
    const isSoftwareGl = detectSoftwareWebGL();
    const isUltra = spec.tier === 'ultra';
    const isVip = spec.tier === 'platinum-vip';

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initialW = container.clientWidth || 1200;
    const initialH = container.clientHeight || 720;
    renderer.setSize(initialW, initialH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050914);
    scene.fog = new THREE.FogExp2(0x050914, isVip ? 0.0135 : 0.017);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.42;
    pmremGenerator.dispose();

    const baseFov = isUltra ? 64 : 60;
    const camera = new THREE.PerspectiveCamera(baseFov, initialW / initialH, 0.14, 90);

    const applyResponsiveCameraFraming = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      camera.aspect = aspect;
      const isMobilePortrait = w < 768 && aspect < 0.95;
      if (isMobilePortrait) {
        // Widen vertical FOV slightly on tall phones so the curved screen & side sconces stay framed,
        // and shift the optical horizon into the upper half above the collapsible bottom sheet.
        camera.fov = Math.min(82, baseFov + (0.95 - aspect) * 44);
        const verticalShiftPx = Math.round(h * 0.15);
        camera.setViewOffset(w, h, 0, verticalShiftPx, w, h);
      } else {
        camera.fov = baseFov;
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
    };
    applyResponsiveCameraFraming(initialW, initialH);

    const initSeat =
      seatsRef.current.find((s) => s.id === activeSeatIdRef.current) ?? seatsRef.current[0];
    if (initSeat) {
      camera.position.set(initSeat.eyeX, initSeat.eyeY, initSeat.eyeZ);
      camera.lookAt(0, spec.screenCenterY, spec.screenZ);
      cameraGlideRef.current.endPos.set(initSeat.eyeX, initSeat.eyeY, initSeat.eyeZ);
      cameraGlideRef.current.targetSeatId = initSeat.id;
    }

    const disposables: { dispose: () => void }[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposables.push(t);
      return t;
    };

    const hallHalfWidth = spec.hallHalfWidthMeters;
    const hallFrontZ = spec.screenZ - 1.6;
    const hallBackZ = spec.firstRowZ + spec.rowsCount * spec.rowSpacingZ + 2.8;
    const hallLength = hallBackZ - hallFrontZ;
    const hallCenterZ = (hallFrontZ + hallBackZ) / 2;
    const hallHeight = Math.max(
      7.4,
      spec.screenCenterY + spec.screenHeightMeters / 2 + 2.1,
      (spec.rowsCount - 1) * spec.rowRiseY + 3.4,
    );

    // 1. Carpeted Riser Tiers, Midnight Slate Step Nosing & Cool Cobalt-Blue LED Strips (#3B82F6)
    const carpetTex = createCarpetTextures(isVip);
    trackTex(carpetTex.map);
    trackTex(carpetTex.bumpMap);

    const carpetMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: carpetTex.map,
        bumpMap: carpetTex.bumpMap,
        bumpScale: 0.018,
        roughness: 0.9,
        metalness: 0.03,
      }),
    );

    const riserTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isVip ? 0x162038 : 0x0f1629,
        roughness: isVip ? 0.42 : 0.82,
        metalness: 0.12,
      }),
    );

    const cobaltLedMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        emissive: 0x3b82f6,
        emissiveIntensity: 2.35,
        roughness: 0.2,
        metalness: 0.4,
      }),
    );

    const apronMesh = new THREE.Mesh(
      trackGeo(
        new THREE.BoxGeometry(
          hallHalfWidth * 2,
          0.22,
          Math.abs(spec.firstRowZ - hallFrontZ) + 1.2,
        ),
      ),
      carpetMat,
    );
    apronMesh.position.set(0, -0.11, (hallFrontZ + spec.firstRowZ) / 2 - 0.3);
    apronMesh.receiveShadow = !isSoftwareGl;
    scene.add(apronMesh);

    const riserGeo = trackGeo(
      new THREE.BoxGeometry(hallHalfWidth * 2, spec.rowRiseY, spec.rowSpacingZ),
    );
    const kickPlateGeo = trackGeo(
      new THREE.BoxGeometry(hallHalfWidth * 2, spec.rowRiseY, 0.055),
    );
    const fullRowLedGeo = trackGeo(
      new THREE.BoxGeometry(hallHalfWidth * 1.92, 0.022, 0.028),
    );
    const aisleNoseLedGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.028, 0.044));
    const aisleRunnerLedGeo = trackGeo(
      new THREE.BoxGeometry(0.024, 0.018, spec.rowSpacingZ * 0.94),
    );

    for (let r = 0; r < spec.rowsCount; r++) {
      const rowY = r * spec.rowRiseY;
      const rowZ = spec.firstRowZ + r * spec.rowSpacingZ;
      const riserFrontZ = rowZ - spec.rowSpacingZ * 0.5;

      const riser = new THREE.Mesh(riserGeo, carpetMat);
      riser.position.set(0, rowY - spec.rowRiseY / 2, rowZ);
      riser.receiveShadow = !isSoftwareGl;
      scene.add(riser);

      // Concrete or VIP dark-slate trimmed step kickplate
      const kick = new THREE.Mesh(kickPlateGeo, riserTrimMat);
      kick.position.set(0, rowY - spec.rowRiseY / 2, riserFrontZ);
      scene.add(kick);

      // Cool cobalt-blue recessed LED edge strip on every riser tier (#3B82F6)
      if (r > 0) {
        const rowLed = new THREE.Mesh(fullRowLedGeo, cobaltLedMat);
        rowLed.position.set(0, rowY + 0.012, riserFrontZ + 0.02);
        scene.add(rowLed);
      }

      // Brighter cobalt-blue stair-nose & aisle runner strips along every walking aisle
      spec.aislesAfterSeats.forEach((aisleAfter) => {
        const xL = computeSeatWorldX(aisleAfter, spec);
        const xR = computeSeatWorldX(aisleAfter + 1, spec);
        const aisleX = (xL + xR) / 2;
        const stepLed = new THREE.Mesh(aisleNoseLedGeo, cobaltLedMat);
        stepLed.position.set(aisleX, rowY + 0.02, riserFrontZ + 0.028);
        scene.add(stepLed);

        for (const edgeSign of [-1, 1]) {
          const runnerLed = new THREE.Mesh(aisleRunnerLedGeo, cobaltLedMat);
          runnerLed.position.set(aisleX + edgeSign * 0.44, rowY + 0.012, rowZ);
          scene.add(runnerLed);
        }
      });
    }

    // 2. Fluted Acoustic Wall Slats, Deep-Blue Architectural Sconces & Ceiling Dolby Atmos Arrays
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x050914,
        roughness: 0.92,
        metalness: 0.04,
      }),
    );
    const acousticSlatMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isVip ? 0x101931 : 0x0d152a,
        roughness: isVip ? 0.58 : 0.74,
        metalness: 0.12,
      }),
    );
    const platinumTrimMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        roughness: 0.22,
        metalness: 0.88,
        clearcoat: 0.4,
      }),
    );
    const sconceGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        emissive: 0x1d4ed8,
        emissiveIntensity: 2.0,
        roughness: 0.25,
      }),
    );

    const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.4, hallHeight + 2, hallLength));
    const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
    leftWall.position.set(-hallHalfWidth - 0.2, hallHeight / 2 - 0.5, hallCenterZ);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
    rightWall.position.set(hallHalfWidth + 0.2, hallHeight / 2 - 0.5, hallCenterZ);
    scene.add(rightWall);

    const backWallGeo = trackGeo(new THREE.BoxGeometry(hallHalfWidth * 2 + 1, hallHeight + 2, 0.5));
    const backWall = new THREE.Mesh(backWallGeo, wallMat);
    backWall.position.set(0, hallHeight / 2 - 0.5, hallBackZ);
    scene.add(backWall);

    const frontWall = new THREE.Mesh(backWallGeo, wallMat);
    frontWall.position.set(0, hallHeight / 2 - 0.5, hallFrontZ - 0.6);
    scene.add(frontWall);

    const ceiling = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(hallHalfWidth * 2 + 1, hallLength)),
      wallMat,
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, hallHeight, hallCenterZ);
    scene.add(ceiling);

    // Fluted acoustic slats along both side walls via InstancedMesh
    const slatCountPerSide = Math.max(24, Math.round(hallLength * 1.8));
    const slatGeo = trackGeo(new THREE.BoxGeometry(0.14, hallHeight - 0.4, 0.16));
    const slatInst = new THREE.InstancedMesh(slatGeo, acousticSlatMat, slatCountPerSide * 2);
    const slatDummy = new THREE.Object3D();
    for (let i = 0; i < slatCountPerSide; i++) {
      const z = hallFrontZ + 1.4 + i * ((hallLength - 2.4) / (slatCountPerSide - 1));
      slatDummy.position.set(-hallHalfWidth + 0.07, hallHeight / 2, z);
      slatDummy.updateMatrix();
      slatInst.setMatrixAt(i * 2, slatDummy.matrix);

      slatDummy.position.set(hallHalfWidth - 0.07, hallHeight / 2, z);
      slatDummy.updateMatrix();
      slatInst.setMatrixAt(i * 2 + 1, slatDummy.matrix);
    }
    slatInst.instanceMatrix.needsUpdate = true;
    slatInst.computeBoundingSphere();
    scene.add(slatInst);

    // Major architectural pilasters & vertical wall-washer sconces
    const pilasterGeo = trackGeo(new THREE.BoxGeometry(0.3, hallHeight, 0.48));
    const sconceHousingGeo = trackGeo(new THREE.BoxGeometry(0.12, 1.8, 0.18));
    const sconceStripGeo = trackGeo(new THREE.BoxGeometry(0.05, 1.65, 0.1));
    const pilasterCount = isVip ? 4 : 6;

    for (let i = 0; i < pilasterCount; i++) {
      const z = hallFrontZ + 2.8 + i * ((hallLength - 4.4) / (pilasterCount - 1));
      const sconceY = Math.min(hallHeight - 1.6, 2.8 + i * 0.28);

      for (const side of [-1, 1]) {
        const pil = new THREE.Mesh(pilasterGeo, acousticSlatMat);
        pil.position.set(side * (hallHalfWidth - 0.15), hallHeight / 2, z);
        scene.add(pil);

        const housing = new THREE.Mesh(sconceHousingGeo, riserTrimMat);
        housing.position.set(side * (hallHalfWidth - 0.3), sconceY, z);
        scene.add(housing);

        const glow = new THREE.Mesh(sconceStripGeo, sconceGlowMat);
        glow.position.set(side * (hallHalfWidth - 0.34), sconceY, z);
        scene.add(glow);
      }
    }

    // Coffered ceiling ribs & proportional overhead Dolby Atmos / Surround speaker arrays
    const ceilingBeamGeo = trackGeo(new THREE.BoxGeometry(hallHalfWidth * 2, 0.22, 0.36));
    const atmosPodGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.24, 0.88));
    const atmosGrillMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x22222c, roughness: 0.5, metalness: 0.6 }),
    );
    const beamRows = isUltra ? 6 : isVip ? 3 : 4;
    const atmosXOffsets = isUltra
      ? [-hallHalfWidth * 0.62, -2.4, 2.4, hallHalfWidth * 0.62]
      : [-hallHalfWidth * 0.48, hallHalfWidth * 0.48];

    for (let b = 0; b < beamRows; b++) {
      const bz = spec.firstRowZ + 1.0 + b * ((hallBackZ - spec.firstRowZ - 3.0) / (beamRows - 1));
      const beam = new THREE.Mesh(ceilingBeamGeo, acousticSlatMat);
      beam.position.set(0, hallHeight - 0.11, bz);
      scene.add(beam);

      for (const ax of atmosXOffsets) {
        const pod = new THREE.Mesh(atmosPodGeo, atmosGrillMat);
        pod.position.set(ax, hallHeight - 0.25, bz + 0.85);
        pod.rotation.x = 0.16;
        scene.add(pod);
      }
    }

    // 3. Proportional Cinema Screen (Giant Concave Curved Perforated Screen on Screen 1) + Velvet Masking
    const filmCanvas = document.createElement('canvas');
    filmCanvas.width = 768;
    filmCanvas.height = 320;
    const filmCtx = filmCanvas.getContext('2d')!;
    drawFilmFrame(filmCtx, filmCanvas.width, filmCanvas.height, 0, movieRef.current, spec);

    const filmTexture = trackTex(new THREE.CanvasTexture(filmCanvas));
    filmTexture.colorSpace = THREE.SRGBColorSpace;
    filmTexture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    const screenGeo = trackGeo(
      spec.isCurvedScreen
        ? createCylindricalScreenGeometry(spec.screenWidthMeters, spec.screenHeightMeters, 0.46, 48)
        : new THREE.PlaneGeometry(spec.screenWidthMeters, spec.screenHeightMeters),
    );
    const screenMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: filmTexture,
        toneMapped: false,
      }),
    );
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, spec.screenCenterY, spec.screenZ);
    scene.add(screenMesh);

    // Velvet matte masking surround (#040711) sized proportionally to hall & screen
    const velvetMaskMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x040711, roughness: 0.96, metalness: 0.02 }),
    );
    const topMask = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(hallHalfWidth * 2, 1.0, 0.32)),
      velvetMaskMat,
    );
    topMask.position.set(
      0,
      spec.screenCenterY + spec.screenHeightMeters / 2 + 0.48,
      spec.screenZ - 0.08,
    );
    scene.add(topMask);

    const botMask = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(hallHalfWidth * 2, 1.1, 0.32)),
      velvetMaskMat,
    );
    botMask.position.set(
      0,
      spec.screenCenterY - spec.screenHeightMeters / 2 - 0.52,
      spec.screenZ - 0.08,
    );
    scene.add(botMask);

    const wingMaskW = Math.max(0.9, hallHalfWidth - spec.screenWidthMeters / 2 + 0.25);
    const sideMaskGeo = trackGeo(
      new THREE.BoxGeometry(wingMaskW, spec.screenHeightMeters + 2.0, 0.4),
    );
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(sideMaskGeo, velvetMaskMat);
      wing.position.set(
        side * (spec.screenWidthMeters / 2 + wingMaskW / 2 - 0.05),
        spec.screenCenterY,
        spec.screenZ + 0.06,
      );
      scene.add(wing);
    }

    const platinumProsceniumStrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.screenWidthMeters + 0.2, 0.045, 0.08)),
      platinumTrimMat,
    );
    platinumProsceniumStrip.position.set(
      0,
      spec.screenCenterY - spec.screenHeightMeters / 2 - 0.01,
      spec.screenZ + 0.14,
    );
    scene.add(platinumProsceniumStrip);

    // 4. Rear Projection Booth Glass Window & Volumetric Projector Beam
    const boothY = hallHeight - 0.95;
    const boothZ = hallBackZ - 0.28;
    const boothFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.8, 0.68, 0.14)),
      riserTrimMat,
    );
    boothFrame.position.set(0, boothY, boothZ);
    scene.add(boothFrame);

    const boothLensGlow = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.15, 20)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xbae6fd,
          transparent: true,
          opacity: 0.88,
        }),
      ),
    );
    boothLensGlow.position.set(0, boothY, boothZ - 0.08);
    boothLensGlow.rotation.y = Math.PI;
    scene.add(boothLensGlow);

    const beamStart = new THREE.Vector3(0, boothY, boothZ - 0.15);
    const beamEnd = new THREE.Vector3(0, spec.screenCenterY + 0.5, spec.screenZ + 0.5);
    const beamLength = beamStart.distanceTo(beamEnd);
    const beamGeo = trackGeo(
      new THREE.CylinderGeometry(0.16, spec.screenWidthMeters * 0.3, beamLength, 32, 1, true),
    );
    const beamMat = trackMat(createVolumetricBeamMaterial());
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    const beamMid = beamStart.clone().add(beamEnd).multiplyScalar(0.5);
    beamMesh.position.copy(beamMid);
    beamMesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      beamStart.clone().sub(beamEnd).normalize(),
    );
    scene.add(beamMesh);

    // 5. Ergonomic Multi-Part Seats + VIP Twin-Pod Recliners, Walnut Side Tables & Glowing Lamps
    const totalSeats = seatsRef.current.length;
    const seatScale = isVip ? 1.44 : 1.0;

    const upholsteryBump = trackTex(createUpholsteryBumpTexture(isVip));
    const seatUpholsteryMat = trackMat(
      isVip
        ? new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            bumpMap: upholsteryBump,
            bumpScale: 0.008,
            roughness: 0.45,
            metalness: 0.05,
            clearcoat: 0.3,
            clearcoatRoughness: 0.28,
          })
        : new THREE.MeshStandardMaterial({
            color: 0xffffff,
            bumpMap: upholsteryBump,
            bumpScale: 0.01,
            roughness: 0.82,
            metalness: 0.03,
          }),
    );

    const frameMetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x111726,
        roughness: 0.36,
        metalness: 0.78,
      }),
    );
    const paddedArmMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isVip ? 0x131b2e : 0x111726,
        roughness: 0.65,
        metalness: 0.12,
      }),
    );
    const cupHolderMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.3,
        metalness: 0.85,
      }),
    );
    const tableSlateMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x141d30,
        roughness: 0.25,
        metalness: 0.12,
        clearcoat: 0.42,
      }),
    );
    const lampShadeGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x7dd3fc,
        emissiveIntensity: 1.55,
        roughness: 0.35,
      }),
    );

    const cushionGeo = trackGeo(
      createBeveledCushionGeometry(0.52 * seatScale, 0.5 * (isVip ? 1.15 : 1)),
    );
    const backrestGeo = trackGeo(createContouredBackrestGeometry(0.5 * seatScale, 0.68));
    const headrestGeo = trackGeo(createBeveledCushionGeometry(0.42 * seatScale, 0.16));
    const armrestGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.07, 0.46));
    const cupRingGeo = trackGeo(new THREE.TorusGeometry(0.03, 0.006, 8, 16));
    cupRingGeo.rotateX(Math.PI / 2);
    const pedestalGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.34, 0.28));
    const aisleStanchionGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.54, 0.18));

    const cushionInst = new THREE.InstancedMesh(cushionGeo, seatUpholsteryMat, totalSeats);
    const backrestInst = new THREE.InstancedMesh(backrestGeo, seatUpholsteryMat, totalSeats);
    const headrestInst = new THREE.InstancedMesh(headrestGeo, seatUpholsteryMat, totalSeats);
    const pedestalInst = new THREE.InstancedMesh(pedestalGeo, frameMetalMat, totalSeats);
    const armrestInst = new THREE.InstancedMesh(armrestGeo, paddedArmMat, totalSeats * 2);
    const cupRingInst = new THREE.InstancedMesh(cupRingGeo, cupHolderMat, totalSeats);

    const aisleSeats = seatsRef.current.filter(
      (s) =>
        s.number === 1 ||
        s.number === spec.seatsPerRow ||
        spec.aislesAfterSeats.includes(s.number) ||
        spec.aislesAfterSeats.includes(s.number - 1),
    );
    const stanchionInst = new THREE.InstancedMesh(
      aisleStanchionGeo,
      frameMetalMat,
      Math.max(1, aisleSeats.length),
    );

    const dummy = new THREE.Object3D();
    const seatPickBoxes: THREE.Mesh[] = [];
    const pickGeo = trackGeo(new THREE.BoxGeometry(0.62 * seatScale, 0.95, 0.68));
    const pickMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));

    let footrestInst: THREE.InstancedMesh | null = null;
    let tableInst: THREE.InstancedMesh | null = null;
    let lampBaseInst: THREE.InstancedMesh | null = null;
    let lampStemInst: THREE.InstancedMesh | null = null;
    let lampShadeInst: THREE.InstancedMesh | null = null;

    const twinPodPairsCount = isVip ? Math.floor(totalSeats / 2) : 0;
    if (isVip) {
      footrestInst = new THREE.InstancedMesh(
        trackGeo(createBeveledCushionGeometry(0.48 * seatScale, 0.3)),
        seatUpholsteryMat,
        totalSeats,
      );
      // 1 dark-slate side table + 1 ice-blue platinum table lamp centered between each twin recliner pair
      tableInst = new THREE.InstancedMesh(
        trackGeo(new THREE.CylinderGeometry(0.18, 0.15, 0.56, 20)),
        tableSlateMat,
        twinPodPairsCount,
      );
      lampBaseInst = new THREE.InstancedMesh(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 0.03, 14)),
        platinumTrimMat,
        twinPodPairsCount,
      );
      lampStemInst = new THREE.InstancedMesh(
        trackGeo(new THREE.CylinderGeometry(0.012, 0.015, 0.14, 10)),
        platinumTrimMat,
        twinPodPairsCount,
      );
      lampShadeInst = new THREE.InstancedMesh(
        trackGeo(new THREE.CylinderGeometry(0.055, 0.085, 0.1, 16)),
        lampShadeGlowMat,
        twinPodPairsCount,
      );
    }

    let stanchionIdx = 0;
    let podPairIdx = 0;

    seatsRef.current.forEach((seat, idx) => {
      const { worldX, worldY, worldZ } = seat;
      const armOffset = 0.28 * seatScale;

      dummy.position.set(worldX, worldY + 0.17, worldZ + 0.04);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      pedestalInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(worldX, worldY + 0.39, worldZ - 0.05);
      dummy.rotation.set(-0.06, 0, 0);
      dummy.updateMatrix();
      cushionInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(worldX, worldY + 0.72, worldZ + 0.24);
      dummy.rotation.set(0.15, 0, 0);
      dummy.updateMatrix();
      backrestInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(worldX, worldY + 1.07, worldZ + 0.23);
      dummy.rotation.set(Math.PI / 2 + 0.08, 0, 0);
      dummy.updateMatrix();
      headrestInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(worldX - armOffset, worldY + 0.58, worldZ - 0.02);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      armrestInst.setMatrixAt(idx * 2, dummy.matrix);

      dummy.position.set(worldX + armOffset, worldY + 0.58, worldZ - 0.02);
      dummy.updateMatrix();
      armrestInst.setMatrixAt(idx * 2 + 1, dummy.matrix);

      dummy.position.set(worldX + armOffset, worldY + 0.614, worldZ - 0.18);
      dummy.updateMatrix();
      cupRingInst.setMatrixAt(idx, dummy.matrix);

      const isLeftAisle = seat.number === 1 || spec.aislesAfterSeats.includes(seat.number - 1);
      const isRightAisle =
        seat.number === spec.seatsPerRow || spec.aislesAfterSeats.includes(seat.number);
      if ((isLeftAisle || isRightAisle) && stanchionIdx < aisleSeats.length) {
        const sideSign = isLeftAisle ? -1 : 1;
        dummy.position.set(worldX + sideSign * (armOffset + 0.045), worldY + 0.27, worldZ + 0.02);
        dummy.updateMatrix();
        stanchionInst.setMatrixAt(stanchionIdx++, dummy.matrix);
      }

      if (isVip && footrestInst) {
        dummy.position.set(worldX, worldY + 0.31, worldZ - 0.44);
        dummy.rotation.set(0.12, 0, 0);
        dummy.updateMatrix();
        footrestInst.setMatrixAt(idx, dummy.matrix);

        // Place shared dark-slate side table + platinum lamp between odd/even twin seats
        if (
          seat.number % 2 === 1 &&
          podPairIdx < twinPodPairsCount &&
          tableInst &&
          lampBaseInst &&
          lampStemInst &&
          lampShadeInst
        ) {
          const partnerX = computeSeatWorldX(seat.number + 1, spec);
          const midX = (worldX + partnerX) / 2;
          const tableZ = worldZ - 0.1;

          dummy.position.set(midX, worldY + 0.28, tableZ);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          tableInst.setMatrixAt(podPairIdx, dummy.matrix);

          dummy.position.set(midX, worldY + 0.575, tableZ + 0.04);
          dummy.updateMatrix();
          lampBaseInst.setMatrixAt(podPairIdx, dummy.matrix);

          dummy.position.set(midX, worldY + 0.66, tableZ + 0.04);
          dummy.updateMatrix();
          lampStemInst.setMatrixAt(podPairIdx, dummy.matrix);

          dummy.position.set(midX, worldY + 0.76, tableZ + 0.04);
          dummy.updateMatrix();
          lampShadeInst.setMatrixAt(podPairIdx, dummy.matrix);

          podPairIdx += 1;
        }
      }

      const pickMesh = new THREE.Mesh(pickGeo, pickMat);
      pickMesh.position.set(worldX, worldY + 0.6, worldZ);
      pickMesh.userData = { seatId: seat.id };
      scene.add(pickMesh);
      seatPickBoxes.push(pickMesh);
    });

    [cushionInst, backrestInst, headrestInst, pedestalInst, armrestInst, cupRingInst].forEach(
      (im) => {
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
        scene.add(im);
      },
    );
    if (aisleSeats.length > 0) {
      stanchionInst.count = stanchionIdx;
      stanchionInst.instanceMatrix.needsUpdate = true;
      stanchionInst.computeBoundingSphere();
      scene.add(stanchionInst);
    }
    if (footrestInst && tableInst && lampBaseInst && lampStemInst && lampShadeInst) {
      [footrestInst, tableInst, lampBaseInst, lampStemInst, lampShadeInst].forEach((im) => {
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
        scene.add(im);
      });
    }

    const updateSeatColors = () => {
      const selectedSet = new Set(selectedSeatIdsRef.current);
      const activeId = activeSeatIdRef.current;

      seatsRef.current.forEach((seat, idx) => {
        if (seat.id === activeId) {
          _color.setHex(0x38bdf8); // Previewed active seat highlight (Luminous Ice Cyan)
        } else if (selectedSet.has(seat.id)) {
          _color.setHex(0x2563eb); // Selected Universal Royal Blue
        } else if (seat.occupied) {
          _color.setHex(0x3a1426); // Occupied deep muted burgundy-plum
        } else if (seat.isPrimeZone) {
          _color.setHex(isVip ? 0x2c3b57 : 0x1e2e4f); // Prime zone navy-slate / VIP dark-slate leather
        } else {
          _color.setHex(isVip ? 0x222d42 : 0x151b2b); // Standard midnight-charcoal / VIP dark-slate leather
        }
        cushionInst.setColorAt(idx, _color);
        backrestInst.setColorAt(idx, _color);
        headrestInst.setColorAt(idx, _color);
        if (footrestInst) footrestInst.setColorAt(idx, _color);
      });

      if (cushionInst.instanceColor) cushionInst.instanceColor.needsUpdate = true;
      if (backrestInst.instanceColor) backrestInst.instanceColor.needsUpdate = true;
      if (headrestInst.instanceColor) headrestInst.instanceColor.needsUpdate = true;
      if (footrestInst?.instanceColor) footrestInst.instanceColor.needsUpdate = true;
      seatColorsDirtyRef.current = false;
    };
    updateSeatColors();

    // 6. Balanced Lighting + Deep-Blue Architectural Fill & Dynamic Screen-Glow Bounce
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0b1224, isVip ? 0.68 : 0.58);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xdbeafe, 0.62);
    keyLight.position.set(5, hallHeight - 0.4, hallCenterZ + 4);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -15;
      keyLight.shadow.camera.right = 15;
      keyLight.shadow.camera.top = 15;
      keyLight.shadow.camera.bottom = -15;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const screenBounceCenter = new THREE.PointLight(0x38bdf8, 6.0, 30, 1.35);
    screenBounceCenter.position.set(0, spec.screenCenterY, spec.screenZ + 3.2);
    scene.add(screenBounceCenter);

    const screenBounceLeft = new THREE.PointLight(0x38bdf8, 2.4, 22, 1.5);
    screenBounceLeft.position.set(
      -spec.screenWidthMeters * 0.35,
      spec.screenCenterY - 0.5,
      spec.screenZ + 2.4,
    );
    scene.add(screenBounceLeft);

    const screenBounceRight = new THREE.PointLight(0x38bdf8, 2.4, 22, 1.5);
    screenBounceRight.position.set(
      spec.screenWidthMeters * 0.35,
      spec.screenCenterY - 0.5,
      spec.screenZ + 2.4,
    );
    scene.add(screenBounceRight);

    const rearFillLight = new THREE.PointLight(0x1d4ed8, isVip ? 2.8 : 2.2, 28, 1.4);
    rearFillLight.position.set(0, hallHeight - 1.1, hallBackZ - 2.4);
    scene.add(rearFillLight);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 7. Pointer & Touch Head-Look (±22° yaw, ±12° pitch) & 3D Seat Picking
    let isDragging = false;
    let activePointerId: number | null = null;
    let dragDist = 0;
    let lastX = 0;
    let lastY = 0;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const maxYawRad = THREE.MathUtils.degToRad(22);
    const maxPitchRad = THREE.MathUtils.degToRad(12);

    const onPointerDown = (e: PointerEvent) => {
      if (isDragging && activePointerId !== null && activePointerId !== e.pointerId) return;
      isDragging = true;
      activePointerId = e.pointerId;
      dragDist = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable in synthetic events
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragDist += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;

      const touchMultiplier = e.pointerType === 'touch' ? 1.35 : 1.0;
      headLookRef.current.targetYaw = THREE.MathUtils.clamp(
        headLookRef.current.targetYaw - dx * 0.0032 * touchMultiplier,
        -maxYawRad,
        maxYawRad,
      );
      headLookRef.current.targetPitch = THREE.MathUtils.clamp(
        headLookRef.current.targetPitch - dy * 0.0028 * touchMultiplier,
        -maxPitchRad,
        maxPitchRad,
      );
    };

    const onPointerCancel = (e: PointerEvent) => {
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      isDragging = false;
      activePointerId = null;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      isDragging = false;
      activePointerId = null;
      try {
        if (renderer.domElement.hasPointerCapture(e.pointerId)) {
          renderer.domElement.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
      if (dragDist < 8) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(seatPickBoxes, false);
        if (hits.length > 0) {
          const hitSeatId = hits[0].object.userData.seatId as string | undefined;
          if (hitSeatId) {
            onFocusSeatRef.current(hitSeatId);
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1200;
      const h = container.clientHeight || 720;
      applyResponsiveCameraFraming(w, h);
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    // 8. Animation Loop (800ms cubic camera easing + 24fps live film canvas)
    let disposed = false;
    let frameId = 0;
    const startMs = performance.now();
    let prevMs = startMs;
    let lastFilmUpdate = -1;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick() {
      if (disposed) return;
      const nowMs = performance.now();
      const delta = Math.min((nowMs - prevMs) * 0.001, 0.1);
      const elapsed = (nowMs - startMs) * 0.001;
      prevMs = nowMs;

      if (seatColorsDirtyRef.current) {
        updateSeatColors();
      }

      if (elapsed - lastFilmUpdate > 0.042) {
        lastFilmUpdate = elapsed;
        const bounce = drawFilmFrame(
          filmCtx,
          filmCanvas.width,
          filmCanvas.height,
          elapsed,
          movieRef.current,
          spec,
        );
        filmTexture.needsUpdate = true;

        screenBounceCenter.color.setRGB(bounce.r, bounce.g, bounce.b);
        screenBounceCenter.intensity = 6.8 * bounce.pulse;
        screenBounceLeft.color.setRGB(bounce.r, bounce.g, bounce.b);
        screenBounceLeft.intensity = 2.6 * bounce.pulse;
        screenBounceRight.color.setRGB(bounce.r, bounce.g, bounce.b);
        screenBounceRight.intensity = 2.6 * bounce.pulse;
        beamMat.uniforms.uColor.value.setRGB(bounce.r, bounce.g, bounce.b);
      }

      const targetSeat =
        seatsRef.current.find((s) => s.id === activeSeatIdRef.current) ?? seatsRef.current[0];

      if (targetSeat) {
        const glide = cameraGlideRef.current;
        if (glide.targetSeatId !== targetSeat.id) {
          glide.active = true;
          glide.startMs = nowMs;
          glide.startPos.copy(camera.position);
          glide.endPos.set(targetSeat.eyeX, targetSeat.eyeY, targetSeat.eyeZ);
          glide.targetSeatId = targetSeat.id;
        }

        if (glide.active) {
          const rawT = (nowMs - glide.startMs) / glide.durationMs;
          if (rawT >= 1) {
            camera.position.copy(glide.endPos);
            glide.active = false;
          } else {
            const k = easeInOutCubic(Math.max(0, rawT));
            camera.position.lerpVectors(glide.startPos, glide.endPos, k);
          }
        }

        const hl = headLookRef.current;
        hl.yaw = THREE.MathUtils.damp(hl.yaw, hl.targetYaw, 8.5, delta);
        hl.pitch = THREE.MathUtils.damp(hl.pitch, hl.targetPitch, 8.5, delta);

        _lookDir
          .set(
            0 - camera.position.x,
            spec.screenCenterY - camera.position.y,
            spec.screenZ - camera.position.z,
          )
          .normalize();

        const baseYaw = Math.atan2(_lookDir.x, _lookDir.z);
        const basePitch = Math.asin(THREE.MathUtils.clamp(_lookDir.y, -0.95, 0.95));

        const finalYaw = baseYaw + hl.yaw;
        const finalPitch = THREE.MathUtils.clamp(basePitch + hl.pitch, -0.85, 0.85);

        const cosP = Math.cos(finalPitch);
        _lookTarget.set(
          camera.position.x + Math.sin(finalYaw) * cosP * 12,
          camera.position.y + Math.sin(finalPitch) * 12,
          camera.position.z + Math.cos(finalYaw) * cosP * 12,
        );
        camera.lookAt(_lookTarget);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [screenId]);

  if (webglError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#060B19] px-6 text-center">
        <p className="font-display text-2xl text-[#F4F4F5]">3D Sightline Preview Unavailable</p>
        <p className="mt-2 max-w-md text-sm text-slate-400">
          Your browser paused WebGL rendering. Switch to the Classic 2D Quick-Book map above to select your seats.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="cinema-3d-canvas"
      data-screen-id={screenId}
      data-active-seat={activeSeatId}
      className="h-full w-full touch-none cursor-grab active:cursor-grabbing select-none"
      aria-label={`Interactive 3D auditorium view from seat ${activeSeatId}`}
    />
  );
};
