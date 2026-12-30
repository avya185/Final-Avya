import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createGlowSpriteTexture, createRng } from './sceneTextures';

interface GlobalScene3DProps {
  theme: 'light' | 'dark';
}

interface CoreUniforms {
  uTime: { value: number };
  uIsDark: { value: number };
  uColorBase: { value: THREE.Color };
  uColorRimA: { value: THREE.Color };
  uColorRimB: { value: THREE.Color };
}

interface LiveThemeRefs {
  fog: THREE.FogExp2 | null;
  auraUniforms: {
    uColorA: { value: THREE.Color };
    uColorB: { value: THREE.Color };
    uOpacity: { value: number };
  } | null;
  gridUniforms: {
    uIsDark: { value: number };
    uLineColor: { value: THREE.Color };
    uAccentColor: { value: THREE.Color };
  } | null;
  coreUniformsList: CoreUniforms[];
  shellWireMat: THREE.LineBasicMaterial | null;
  ringPrimaryMat: THREE.MeshStandardMaterial | null;
  ringSecondaryMat: THREE.MeshStandardMaterial | null;
  ringBeadMat: THREE.MeshBasicMaterial | null;
  latticeNodeMat: THREE.PointsMaterial | null;
  latticeLineMat: THREE.LineBasicMaterial | null;
  pulseMat: THREE.SpriteMaterial | null;
  dustMat: THREE.PointsMaterial | null;
  ambient: THREE.HemisphereLight | null;
  keyLight: THREE.DirectionalLight | null;
  rimLight: THREE.PointLight | null;
  fillLight: THREE.PointLight | null;
}

/**
 * Generates an evenly spaced Fibonacci sphere point cloud with crisp
 * nearest-neighbor geodesic connection edges for an exact, minimal AI look.
 */
function buildFibonacciLattice(count: number, radius: number, maxEdgeDist: number) {
  const pts: THREE.Vector3[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    pts.push(
      new THREE.Vector3(
        Math.cos(theta) * rAtY * radius,
        y * radius,
        Math.sin(theta) * rAtY * radius
      )
    );
  }

  const posArr = new Float32Array(count * 3);
  pts.forEach((p, i) => {
    posArr[i * 3] = p.x;
    posArr[i * 3 + 1] = p.y;
    posArr[i * 3 + 2] = p.z;
  });

  const lineVerts: number[] = [];
  const edges: Array<[THREE.Vector3, THREE.Vector3]> = [];
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      if (pts[i].distanceTo(pts[j]) <= maxEdgeDist) {
        lineVerts.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
        edges.push([pts[i], pts[j]]);
      }
    }
  }

  const pointsGeom = new THREE.BufferGeometry();
  pointsGeom.setAttribute('position', new THREE.BufferAttribute(posArr, 3));

  const linesGeom = new THREE.BufferGeometry();
  linesGeom.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));

  return { pointsGeom, linesGeom, edges };
}

/**
 * GlobalScene3D v3 — Minimal Precision Kinetic AI Architecture
 * - Calm optical aurora atmosphere + sleek anti-aliased moving horizon grid
 * - 3 minimalist, high-precision kinetic AI Optical Core assemblies (no boxy chips):
 *   iridescent Fresnel refractive glass core shader, ultra-thin counter-rotating
 *   machined orbital gyro rings with glowing photon beads, and Fibonacci neural
 *   geodesic lattice with travelling data pulses
 * - Smooth GPU-friendly animation, gentle pointer/scroll parallax, visibility pause,
 *   and seamless Light / Dark mode material switching without context loss
 */
export default function GlobalScene3D({ theme }: GlobalScene3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<'light' | 'dark'>(theme);
  const refs = useRef<LiveThemeRefs>({
    fog: null,
    auraUniforms: null,
    gridUniforms: null,
    coreUniformsList: [],
    shellWireMat: null,
    ringPrimaryMat: null,
    ringSecondaryMat: null,
    ringBeadMat: null,
    latticeNodeMat: null,
    latticeLineMat: null,
    pulseMat: null,
    dustMat: null,
    ambient: null,
    keyLight: null,
    rimLight: null,
    fillLight: null,
  });

  // Live theme switch without rebuilding WebGL context
  useEffect(() => {
    themeRef.current = theme;
    const isDark = theme === 'dark';
    const r = refs.current;

    if (r.fog) {
      r.fog.color.setHex(isDark ? 0x100820 : 0xf7f5fb);
      r.fog.density = isDark ? 0.025 : 0.018;
    }

    if (r.auraUniforms?.uColorA && r.auraUniforms?.uColorB && r.auraUniforms?.uOpacity) {
      r.auraUniforms.uColorA.value.setHex(isDark ? 0x401070 : 0xd8b4fe);
      r.auraUniforms.uColorB.value.setHex(isDark ? 0x582090 : 0xb8b8b8);
      r.auraUniforms.uOpacity.value = isDark ? 0.14 : 0.18;
    }

    if (r.gridUniforms?.uIsDark && r.gridUniforms?.uLineColor && r.gridUniforms?.uAccentColor) {
      r.gridUniforms.uIsDark.value = isDark ? 1.0 : 0.0;
      r.gridUniforms.uLineColor.value.setHex(isDark ? 0x582090 : 0x582090);
      r.gridUniforms.uAccentColor.value.setHex(isDark ? 0xc878f8 : 0x401070);
    }

    r.coreUniformsList?.forEach((u) => {
      if (!u?.uIsDark || !u?.uColorBase || !u?.uColorRimA || !u?.uColorRimB) return;
      u.uIsDark.value = isDark ? 1.0 : 0.0;
      u.uColorBase.value.setHex(isDark ? 0x100820 : 0xf7f5fb);
      u.uColorRimA.value.setHex(isDark ? 0xc878f8 : 0x582090);
      u.uColorRimB.value.setHex(isDark ? 0xb85ee6 : 0x602098);
    });

    if (r.shellWireMat) {
      r.shellWireMat.color.setHex(isDark ? 0xc878f8 : 0x582090);
      r.shellWireMat.opacity = isDark ? 0.22 : 0.14;
    }
    if (r.ringPrimaryMat) {
      r.ringPrimaryMat.color.setHex(isDark ? 0xb8b8b8 : 0x582090);
      r.ringPrimaryMat.emissive.setHex(isDark ? 0x582090 : 0x401070);
      r.ringPrimaryMat.emissiveIntensity = isDark ? 0.42 : 0.16;
      r.ringPrimaryMat.metalness = 0.92;
      r.ringPrimaryMat.roughness = isDark ? 0.18 : 0.28;
      r.ringPrimaryMat.opacity = isDark ? 0.85 : 0.56;
    }
    if (r.ringSecondaryMat) {
      r.ringSecondaryMat.color.setHex(isDark ? 0xc878f8 : 0x401070);
      r.ringSecondaryMat.emissive.setHex(isDark ? 0x582090 : 0x401070);
      r.ringSecondaryMat.emissiveIntensity = isDark ? 0.48 : 0.15;
      r.ringSecondaryMat.metalness = 0.9;
      r.ringSecondaryMat.roughness = isDark ? 0.2 : 0.3;
      r.ringSecondaryMat.opacity = isDark ? 0.72 : 0.45;
    }
    if (r.ringBeadMat) {
      r.ringBeadMat.color.setHex(isDark ? 0xc878f8 : 0x582090);
      r.ringBeadMat.opacity = isDark ? 0.95 : 0.82;
    }
    if (r.latticeNodeMat) {
      r.latticeNodeMat.color.setHex(isDark ? 0xc878f8 : 0x401070);
      r.latticeNodeMat.opacity = isDark ? 0.78 : 0.56;
    }
    if (r.latticeLineMat) {
      r.latticeLineMat.color.setHex(isDark ? 0xb8b8b8 : 0x582090);
      r.latticeLineMat.opacity = isDark ? 0.2 : 0.13;
    }
    if (r.pulseMat) {
      r.pulseMat.color.setHex(isDark ? 0xc878f8 : 0x401070);
      r.pulseMat.opacity = isDark ? 0.88 : 0.75;
      r.pulseMat.blending = isDark ? THREE.AdditiveBlending : THREE.NormalBlending;
    }
    if (r.dustMat) {
      r.dustMat.color.setHex(isDark ? 0xb8b8b8 : 0x582090);
      r.dustMat.opacity = isDark ? 0.34 : 0.24;
    }
    if (r.ambient) {
      r.ambient.color.setHex(isDark ? 0xcbd5e1 : 0xffffff);
      r.ambient.groundColor.setHex(isDark ? 0x181028 : 0xe2d8f0);
      r.ambient.intensity = isDark ? 1.0 : 1.25;
    }
    if (r.keyLight) r.keyLight.intensity = isDark ? 3.4 : 2.1;
    if (r.rimLight) r.rimLight.intensity = isDark ? 4.4 : 1.6;
    if (r.fillLight) r.fillLight.intensity = isDark ? 2.8 : 1.2;
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarseMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isCoarseMobile,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      return;
    }

    const isDarkInit = themeRef.current === 'dark';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarseMobile ? 1.25 : 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(isDarkInit ? 0x100820 : 0xf7f5fb, isDarkInit ? 0.025 : 0.018);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 0.65, 14.8);

    // Clean studio 3-point lighting
    const ambient = new THREE.HemisphereLight(
      isDarkInit ? 0xcbd5e1 : 0xffffff,
      isDarkInit ? 0x181028 : 0xe2d8f0,
      isDarkInit ? 1.0 : 1.25
    );
    const keyLight = new THREE.DirectionalLight(0xf2ebf8, isDarkInit ? 3.4 : 2.1);
    keyLight.position.set(9, 12, 14);
    const rimLight = new THREE.PointLight(0xc878f8, isDarkInit ? 4.4 : 1.6, 55);
    rimLight.position.set(-11, 5, 7);
    const fillLight = new THREE.PointLight(0xb85ee6, isDarkInit ? 2.8 : 1.2, 55);
    fillLight.position.set(12, -5, 5);
    scene.add(ambient, keyLight, rimLight, fillLight);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const rng = createRng(202612);
    const glowTex = createGlowSpriteTexture();
    textures.push(glowTex);

    // ------------------------------------------------------------------
    // 1. Calm Optical Aurora Backdrop Mist
    // ------------------------------------------------------------------
    const auraUniforms = {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(isDarkInit ? 0x401070 : 0xd8b4fe) },
      uColorB: { value: new THREE.Color(isDarkInit ? 0x582090 : 0xb8b8b8) },
      uOpacity: { value: isDarkInit ? 0.14 : 0.18 },
    };
    const auraGeom = new THREE.PlaneGeometry(58, 34);
    const auraMat = new THREE.ShaderMaterial({
      uniforms: auraUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        varying vec2 vUv;

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          vec2 c1 = vec2(-0.48 + sin(uTime * 0.16) * 0.12, 0.25 + cos(uTime * 0.13) * 0.08);
          vec2 c2 = vec2(0.5 + cos(uTime * 0.14) * 0.1, -0.2 + sin(uTime * 0.11) * 0.08);
          float g1 = exp(-dot(p - c1, p - c1) * 2.3);
          float g2 = exp(-dot(p - c2, p - c2) * 2.6);
          vec3 col = uColorA * g1 + uColorB * g2;
          float alpha = clamp((g1 + g2) * uOpacity, 0.0, 0.36);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const auraPlane = new THREE.Mesh(auraGeom, auraMat);
    auraPlane.position.set(0, 0.8, -19);
    scene.add(auraPlane);
    geometries.push(auraGeom);
    materials.push(auraMat);

    // ------------------------------------------------------------------
    // 2. Simple Anti-Aliased Moving Perspective Grid Floor
    // ------------------------------------------------------------------
    const gridUniforms = {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uIsDark: { value: isDarkInit ? 1.0 : 0.0 },
      uLineColor: { value: new THREE.Color(isDarkInit ? 0x582090 : 0x582090) },
      uAccentColor: { value: new THREE.Color(isDarkInit ? 0xc878f8 : 0x401070) },
    };
    const gridGeom = new THREE.PlaneGeometry(92, 92, 1, 1);
    gridGeom.rotateX(-Math.PI / 2);

    const gridMat = new THREE.ShaderMaterial({
      uniforms: gridUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uScroll;
        uniform float uIsDark;
        uniform vec3 uLineColor;
        uniform vec3 uAccentColor;
        varying vec3 vWorld;

        float lineMask(vec2 coord, float width) {
          vec2 cell = abs(fract(coord - 0.5) - 0.5);
          return 1.0 - smoothstep(0.0, width, min(cell.x, cell.y));
        }

        void main() {
          vec2 p = vWorld.xz;
          float dist = length(vWorld - cameraPosition);
          float w = mix(0.015, 0.052, clamp(dist / 48.0, 0.0, 1.0));

          vec2 uv = vec2(p.x, p.y + uTime * 0.85 + uScroll * 2.2) * 0.48;
          float grid = lineMask(uv, w);

          // Tiny dot intersections
          vec2 cell = abs(fract(uv - 0.5) - 0.5);
          float dotPt = 1.0 - smoothstep(0.0, 0.048, length(cell));

          // Soft travelling wave sweep forward along Z
          float sweepZ = mod(-uTime * 6.5, 42.0) - 26.0;
          float sweep = exp(-pow(p.y - sweepZ, 2.0) * 0.08);

          float radialFade = 1.0 - smoothstep(8.0, 38.0, length(p - vec2(0.0, -7.0)));
          float nearFade = smoothstep(2.0, 7.5, dist);

          float strength = mix(0.32, 0.56, uIsDark);
          vec3 col = mix(uLineColor, uAccentColor, sweep * 0.72);
          float alpha = (grid * 0.24 + dotPt * 0.26 + sweep * grid * 0.34) * radialFade * nearFade * strength;

          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.42));
        }
      `,
    });
    const gridFloor = new THREE.Mesh(gridGeom, gridMat);
    gridFloor.position.set(0, -5.8, -8);
    scene.add(gridFloor);
    geometries.push(gridGeom);
    materials.push(gridMat);

    // ------------------------------------------------------------------
    // 3. Sleek Kinetic AI Optical Core Sculptures
    //    Iridescent Fresnel glass sphere + counter-rotating machined orbital
    //    gyro rings + glowing photon beads + Fibonacci neural lattice
    // ------------------------------------------------------------------
    const shellWireMat = new THREE.LineBasicMaterial({
      color: isDarkInit ? 0xc878f8 : 0x582090,
      transparent: true,
      opacity: isDarkInit ? 0.22 : 0.14,
    });
    const ringPrimaryMat = new THREE.MeshStandardMaterial({
      color: isDarkInit ? 0xb8b8b8 : 0x582090,
      emissive: isDarkInit ? 0x582090 : 0x401070,
      emissiveIntensity: isDarkInit ? 0.42 : 0.16,
      metalness: 0.92,
      roughness: isDarkInit ? 0.18 : 0.28,
      transparent: true,
      opacity: isDarkInit ? 0.85 : 0.56,
    });
    const ringSecondaryMat = new THREE.MeshStandardMaterial({
      color: isDarkInit ? 0xc878f8 : 0x401070,
      emissive: isDarkInit ? 0x582090 : 0x401070,
      emissiveIntensity: isDarkInit ? 0.48 : 0.15,
      metalness: 0.9,
      roughness: isDarkInit ? 0.2 : 0.3,
      transparent: true,
      opacity: isDarkInit ? 0.72 : 0.45,
    });
    const ringBeadMat = new THREE.MeshBasicMaterial({
      color: isDarkInit ? 0xc878f8 : 0x582090,
      transparent: true,
      opacity: isDarkInit ? 0.95 : 0.82,
    });
    const latticeNodeMat = new THREE.PointsMaterial({
      map: glowTex,
      color: isDarkInit ? 0xc878f8 : 0x401070,
      size: 0.16,
      transparent: true,
      opacity: isDarkInit ? 0.78 : 0.56,
      depthWrite: false,
    });
    const latticeLineMat = new THREE.LineBasicMaterial({
      color: isDarkInit ? 0xb8b8b8 : 0x582090,
      transparent: true,
      opacity: isDarkInit ? 0.2 : 0.13,
    });
    const pulseMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: isDarkInit ? 0xc878f8 : 0x401070,
      transparent: true,
      opacity: isDarkInit ? 0.88 : 0.75,
      depthWrite: false,
      blending: isDarkInit ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    materials.push(
      shellWireMat,
      ringPrimaryMat,
      ringSecondaryMat,
      ringBeadMat,
      latticeNodeMat,
      latticeLineMat,
      pulseMat
    );

    // Shared precision geometries
    const coreSphereGeom = new THREE.SphereGeometry(1.0, 48, 48);
    const wireShellGeom = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.18, 1));
    const torusOuterGeom = new THREE.TorusGeometry(1.75, 0.016, 12, 120);
    const torusMidGeom = new THREE.TorusGeometry(1.5, 0.013, 12, 108, Math.PI * 1.55);
    const torusInnerGeom = new THREE.TorusGeometry(1.3, 0.011, 10, 96);
    const beadGeom = new THREE.SphereGeometry(0.048, 12, 12);
    const { pointsGeom: latPtsGeom, linesGeom: latLinesGeom, edges: latEdges } = buildFibonacciLattice(
      isCoarseMobile ? 40 : 54,
      2.18,
      1.12
    );
    geometries.push(
      coreSphereGeom,
      wireShellGeom,
      torusOuterGeom,
      torusMidGeom,
      torusInnerGeom,
      beadGeom,
      latPtsGeom,
      latLinesGeom
    );

    interface CoreAssembly {
      root: THREE.Group;
      wire: THREE.LineSegments;
      ringOuter: THREE.Group;
      ringMid: THREE.Group;
      ringInner: THREE.Group;
      lattice: THREE.Group;
      basePos: THREE.Vector3;
      phase: number;
      speed: number;
    }
    interface EdgePulse {
      sprite: THREE.Sprite;
      a: THREE.Vector3;
      b: THREE.Vector3;
      t: number;
      speed: number;
    }

    const coreUniformsList: CoreUniforms[] = [];
    const assemblies: CoreAssembly[] = [];
    const edgePulses: EdgePulse[] = [];

    const createCoreMaterial = (phase: number) => {
      const uniforms: CoreUniforms & { uPhase: { value: number } } = {
        uTime: { value: 0 },
        uPhase: { value: phase },
        uIsDark: { value: isDarkInit ? 1.0 : 0.0 },
        uColorBase: { value: new THREE.Color(isDarkInit ? 0x100820 : 0xf7f5fb) },
        uColorRimA: { value: new THREE.Color(isDarkInit ? 0xc878f8 : 0x582090) },
        uColorRimB: { value: new THREE.Color(isDarkInit ? 0xb85ee6 : 0x602098) },
      };
      coreUniformsList.push(uniforms);

      const mat = new THREE.ShaderMaterial({
        uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
        transparent: true,
        depthWrite: true,
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uPhase;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          varying vec3 vLocalPos;

          void main() {
            // Ultra-subtle organic harmonic ripple across the optical core
            float wave =
              sin(position.x * 3.8 + uTime * 1.15 + uPhase) *
              cos(position.y * 3.6 - uTime * 0.9 + uPhase) *
              sin(position.z * 3.4 + uTime * 0.75);
            vec3 displaced = position + normal * wave * 0.038;
            vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vViewDir = normalize(-mv.xyz);
            vLocalPos = position;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uPhase;
          uniform float uIsDark;
          uniform vec3 uColorBase;
          uniform vec3 uColorRimA;
          uniform vec3 uColorRimB;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          varying vec3 vLocalPos;

          void main() {
            vec3 n = normalize(vNormal);
            vec3 v = normalize(vViewDir);
            float ndotv = clamp(dot(n, v), 0.0, 1.0);
            float fresnel = pow(1.0 - ndotv, 2.6);

            // Smooth iridescent shifting band
            float band = 0.5 + 0.5 * sin(vLocalPos.y * 3.0 + vLocalPos.x * 2.2 + uTime * 0.7 + uPhase);
            vec3 rimColor = mix(uColorRimA, uColorRimB, band);

            // Soft crisp studio specular glint
            vec3 lightDir = normalize(vec3(0.55, 0.72, 0.65));
            vec3 halfVec = normalize(lightDir + v);
            float spec = pow(max(dot(n, halfVec), 0.0), 42.0);

            vec3 col = mix(uColorBase, rimColor, fresnel * mix(0.75, 1.0, uIsDark));
            col += mix(vec3(1.0), rimColor, 0.45) * spec * mix(0.65, 0.95, uIsDark);

            // Internal faint energy veins
            float scan = smoothstep(0.92, 0.99, sin(vLocalPos.y * 14.0 - uTime * 1.4 + uPhase));
            col += rimColor * scan * mix(0.18, 0.35, uIsDark);

            float alpha = mix(0.24, 0.58, fresnel) + spec * 0.25;
            gl_FragColor = vec4(col, clamp(alpha * mix(0.86, 0.96, uIsDark), 0.0, 0.92));
          }
        `,
      });
      materials.push(mat);
      return { mat, uniforms };
    };

    const specs: Array<{ pos: [number, number, number]; scale: number; speed: number; phase: number; showLattice: boolean }> = [
      { pos: [-7.9, 1.85, -4.8], scale: 1.15, speed: 0.26, phase: 0.4, showLattice: true },
      { pos: [8.4, -2.55, -5.6], scale: 0.98, speed: -0.22, phase: 2.3, showLattice: true },
      { pos: [1.8, 5.2, -10.8], scale: 0.72, speed: 0.18, phase: 4.1, showLattice: false },
    ];

    specs.forEach((spec, idx) => {
      const root = new THREE.Group();
      root.position.set(...spec.pos);
      root.scale.setScalar(spec.scale);

      // 1. Translucent iridescent Fresnel core lens
      const { mat: coreMat } = createCoreMaterial(spec.phase);
      const coreMesh = new THREE.Mesh(coreSphereGeom, coreMat);
      root.add(coreMesh);

      // 2. Crisp precision geodesic inner wireframe cage
      const wire = new THREE.LineSegments(wireShellGeom, shellWireMat);
      root.add(wire);

      // 3. Outer machined orbital ring with 2 glowing travelling beads
      const ringOuter = new THREE.Group();
      ringOuter.rotation.set(0.55 + idx * 0.25, 0.3, 0.15);
      ringOuter.add(new THREE.Mesh(torusOuterGeom, ringPrimaryMat));
      for (let b = 0; b < 2; b++) {
        const ang = b * Math.PI;
        const bead = new THREE.Mesh(beadGeom, ringBeadMat);
        bead.position.set(Math.cos(ang) * 1.75, Math.sin(ang) * 1.75, 0);
        ringOuter.add(bead);
      }
      root.add(ringOuter);

      // 4. Counter-rotating tilted split-arc middle orbital ring
      const ringMid = new THREE.Group();
      ringMid.rotation.set(-0.78, 0.65 - idx * 0.2, 0.4);
      ringMid.add(new THREE.Mesh(torusMidGeom, ringSecondaryMat));
      const midBead = new THREE.Mesh(beadGeom, ringBeadMat);
      midBead.position.set(1.5, 0, 0);
      ringMid.add(midBead);
      root.add(ringMid);

      // 5. Inner precision equatorial gimbal ring
      const ringInner = new THREE.Group();
      ringInner.rotation.set(1.18, -0.35, 0.2);
      ringInner.add(new THREE.Mesh(torusInnerGeom, ringPrimaryMat));
      root.add(ringInner);

      // 6. Optional outer Fibonacci neural lattice + travelling photon packets
      const lattice = new THREE.Group();
      if (spec.showLattice) {
        lattice.add(new THREE.Points(latPtsGeom, latticeNodeMat));
        lattice.add(new THREE.LineSegments(latLinesGeom, latticeLineMat));
        const pCount = Math.min(isCoarseMobile ? 4 : 7, latEdges.length);
        for (let k = 0; k < pCount; k++) {
          const [a, b] = latEdges[Math.floor(rng() * latEdges.length)];
          const s = new THREE.Sprite(pulseMat);
          s.scale.setScalar(0.28);
          lattice.add(s);
          edgePulses.push({
            sprite: s,
            a,
            b,
            t: rng(),
            speed: 0.28 + rng() * 0.34,
          });
        }
      }
      root.add(lattice);

      scene.add(root);
      assemblies.push({
        root,
        wire,
        ringOuter,
        ringMid,
        ringInner,
        lattice,
        basePos: new THREE.Vector3(...spec.pos),
        phase: spec.phase,
        speed: spec.speed,
      });
    });

    // ------------------------------------------------------------------
    // 4. Minimal Floating Optical Dust Motes (subtle depth parallax)
    // ------------------------------------------------------------------
    const dustCount = isCoarseMobile ? 100 : 170;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (rng() - 0.5) * 42;
      dustPos[i * 3 + 1] = (rng() - 0.5) * 26;
      dustPos[i * 3 + 2] = -18 + rng() * 22;
    }
    const dustGeom = new THREE.BufferGeometry();
    dustGeom.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      map: glowTex,
      color: isDarkInit ? 0xb8b8b8 : 0x582090,
      size: 0.14,
      transparent: true,
      opacity: isDarkInit ? 0.34 : 0.24,
      depthWrite: false,
    });
    const dustPts = new THREE.Points(dustGeom, dustMat);
    scene.add(dustPts);
    geometries.push(dustGeom);
    materials.push(dustMat);

    refs.current = {
      fog,
      auraUniforms,
      gridUniforms,
      coreUniformsList,
      shellWireMat,
      ringPrimaryMat,
      ringSecondaryMat,
      ringBeadMat,
      latticeNodeMat,
      latticeLineMat,
      pulseMat,
      dustMat,
      ambient,
      keyLight,
      rimLight,
      fillLight,
    };

    const targetMouse = { x: 0, y: 0 };
    const currentMouse = { x: 0, y: 0 };
    let scrollY = window.scrollY;
    let smoothScroll = scrollY;
    let isPaused = document.hidden;
    let resizeTimer = 0;

    const onPointerMove = (e: PointerEvent) => {
      targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onScroll = () => {
      scrollY = window.scrollY;
    };
    const onResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = 0;
        const w = window.innerWidth;
        const h = window.innerHeight;
        const mobileNow = window.matchMedia('(pointer: coarse)').matches || w < 768;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileNow ? 1.25 : 1.5));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        if (isPaused || prefersReduced) stepFrame();
      }, 120);
    };

    const clock = new THREE.Clock();
    let frameId = 0;

    const onVisibility = () => {
      isPaused = document.hidden;
      if (isPaused) {
        if (frameId) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
        }
      } else {
        clock.getDelta();
        if (!frameId) frameId = window.requestAnimationFrame(loop);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    const stepFrame = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.04;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.04;
      smoothScroll += (scrollY - smoothScroll) * 0.045;

      const scrollNorm = smoothScroll * 0.001;
      camera.position.x = currentMouse.x * 1.25;
      camera.position.y = 0.65 + currentMouse.y * 0.6 - Math.sin(scrollNorm) * 0.55;
      camera.position.z = 14.8 - Math.min(scrollNorm * 1.3, 2.2);
      camera.lookAt(0, -0.15, -6.0);

      gridUniforms.uScroll.value = scrollNorm;

      if (!prefersReduced) {
        auraUniforms.uTime.value = elapsed;
        gridUniforms.uTime.value = elapsed;

        coreUniformsList.forEach((u) => {
          u.uTime.value = elapsed;
        });

        assemblies.forEach((a) => {
          a.root.position.y = a.basePos.y + Math.sin(elapsed * 0.55 + a.phase) * 0.34;
          a.wire.rotation.y += dt * a.speed * 0.55;
          a.wire.rotation.x += dt * a.speed * 0.28;
          a.ringOuter.rotation.z += dt * a.speed * 0.85;
          a.ringOuter.rotation.y += dt * a.speed * 0.24;
          a.ringMid.rotation.z -= dt * a.speed * 1.15;
          a.ringInner.rotation.x += dt * a.speed * 0.72;
          a.ringInner.rotation.z += dt * a.speed * 0.4;
          a.lattice.rotation.y += dt * a.speed * 0.26;
          a.lattice.rotation.x = Math.sin(elapsed * 0.24 + a.phase) * 0.14;
        });

        for (let i = 0; i < edgePulses.length; i++) {
          const ep = edgePulses[i];
          ep.t = (ep.t + dt * ep.speed) % 1;
          ep.sprite.position.lerpVectors(ep.a, ep.b, ep.t);
        }

        dustPts.rotation.y = elapsed * 0.015;
        dustPts.position.y = Math.sin(elapsed * 0.16) * 0.55;
      }

      renderer.render(scene, camera);
    };

    const loop = () => {
      frameId = 0;
      if (isPaused) return;
      stepFrame();
      frameId = window.requestAnimationFrame(loop);
    };

    stepFrame();
    if (!isPaused) frameId = window.requestAnimationFrame(loop);

    return () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      refs.current = {
        fog: null,
        auraUniforms: null,
        gridUniforms: null,
        coreUniformsList: [],
        shellWireMat: null,
        ringPrimaryMat: null,
        ringSecondaryMat: null,
        ringBeadMat: null,
        latticeNodeMat: null,
        latticeLineMat: null,
        pulseMat: null,
        dustMat: null,
        ambient: null,
        keyLight: null,
        rimLight: null,
        fillLight: null,
      };
    };
  }, []);

  return <div ref={containerRef} className="mvx-global-3d-canvas" aria-hidden="true" />;
}
