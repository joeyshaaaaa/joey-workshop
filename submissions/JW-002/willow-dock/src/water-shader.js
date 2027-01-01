import * as THREE from 'three';

const MAX_RIPPLES = 8;

/**
 * Shared wave elevation equation evaluated identically in JS (for bobber/lily-pad buoyancy)
 * and GLSL vertex shader (for water surface mesh), keeping bobber-water contact exact.
 */
export function sampleLakeWaveHeight(x, z, time, baseY = 0) {
  const w1 = Math.sin(x * 0.65 + time * 1.15) * 0.018;
  const w2 = Math.cos(z * 0.82 - time * 0.92) * 0.015;
  const w3 = Math.sin((x * 0.45 - z * 0.55) * 1.35 + time * 1.65) * 0.008;
  return baseY + w1 + w2 + w3;
}

const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying float vWaveH;

  float sampleWave(vec2 xz, float t) {
    float w1 = sin(xz.x * 0.65 + t * 1.15) * 0.018;
    float w2 = cos(xz.y * 0.82 - t * 0.92) * 0.015;
    float w3 = sin((xz.x * 0.45 - xz.y * 0.55) * 1.35 + t * 1.65) * 0.008;
    return w1 + w2 + w3;
  }

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    float h = sampleWave(worldPos.xz, uTime);
    worldPos.y += h;
    vWaveH = h;
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uFoamColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uShoreZ;
  uniform vec4 uRipples[${MAX_RIPPLES}]; // xy = world xz, z = startTime, w = intensity

  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying float vWaveH;

  float causticPattern(vec2 p, float t) {
    vec2 a = p * 1.15 + vec2(t * 0.16, -t * 0.11);
    vec2 b = p * 1.65 + vec2(-t * 0.13, t * 0.18);
    float c1 = sin(a.x + sin(a.y * 1.3)) * cos(a.y + cos(a.x * 1.1));
    float c2 = sin(b.x * 1.2 - cos(b.y)) * cos(b.y * 1.1 + sin(b.x));
    return smoothstep(0.32, 0.95, 0.5 + 0.32 * (c1 + c2));
  }

  void main() {
    vec2 xz = vWorldPos.xz;

    // Distance from wooden shore bank creates gentle turquoise -> deep pine-teal depth transition
    float shoreDist = clamp((uShoreZ - xz.y) / 11.5, 0.0, 1.0);
    float radialFade = clamp(length(xz * vec2(0.055, 0.045)), 0.0, 1.0);
    float depthFactor = clamp(shoreDist * 0.8 + radialFade * 0.35, 0.0, 1.0);

    vec3 baseCol = mix(uShallowColor, uDeepColor, smoothstep(0.0, 1.0, depthFactor));

    // Gentle sunlit underwater caustics near shallow pier zone
    float caustics = causticPattern(xz * 0.82, uTime);
    baseCol += uSunColor * caustics * (0.14 * (1.0 - depthFactor * 0.65));

    // Analytic soft normal from wave derivatives + interactive concentric ripples
    float dHx = cos(xz.x * 0.65 + uTime * 1.15) * 0.018 * 0.65;
    float dHz = -sin(xz.y * 0.82 - uTime * 0.92) * 0.015 * 0.82;
    float rippleFoam = 0.0;

    for (int i = 0; i < ${MAX_RIPPLES}; i++) {
      vec4 rp = uRipples[i];
      if (rp.w > 0.001) {
        float age = uTime - rp.z;
        if (age >= 0.0 && age < 2.6) {
          vec2 delta = xz - rp.xy;
          float dist = length(delta);
          float speed = 1.45 + rp.w * 0.45;
          float radius = age * speed;
          float band = exp(-pow((dist - radius) * 5.2, 2.0));
          float ring2 = exp(-pow((dist - max(0.0, radius - 0.30)) * 6.0, 2.0)) * 0.42;
          float fade = (1.0 - smoothstep(0.15, 2.35, age)) * rp.w;
          float wave = sin((dist - radius) * 20.0) * (band + ring2) * fade;
          vec2 dir = dist > 0.001 ? delta / dist : vec2(0.0);
          dHx += dir.x * wave * 0.22;
          dHz += dir.y * wave * 0.22;
          rippleFoam += (band * 0.62 + ring2 * 0.34) * fade;
        }
      }
    }

    vec3 N = normalize(vec3(-dHx * 2.4, 1.0, -dHz * 2.4));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);

    // Fresnel sky reflection + warm afternoon sun sparkle
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    vec3 skyReflect = vec3(0.84, 0.93, 0.95);
    vec3 col = mix(baseCol, skyReflect, clamp(fresnel * 0.48, 0.0, 0.52));

    float spec = pow(max(dot(N, H), 0.0), 68.0);
    col += uSunColor * spec * 0.72;

    // Subtle shoreline foam near bank and dock pilings
    float shoreLine = 1.0 - smoothstep(0.0, 0.78, abs(uShoreZ - xz.y) + sin(xz.x * 2.6 + uTime * 1.4) * 0.12);
    float foam = clamp(rippleFoam * 0.68 + shoreLine * 0.36, 0.0, 0.78);
    col = mix(col, uFoamColor, foam);

    // Subtle crest brightness
    col += vec3(0.04, 0.06, 0.05) * smoothstep(0.01, 0.04, vWaveH);

    // Match Three.js linear fog
    float camDist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(uFogNear, uFogFar, camDist);
    col = mix(col, uFogColor, fogFactor);

    gl_FragColor = vec4(col, 0.94);
  }
`;

/**
 * Creates a stylized lakeside water surface mesh with synchronized wave height
 * and a pool of 8 GPU ripple rings driven by bobber splashdowns, nibbles, and fish thrashing.
 */
export function createLakeWater(options = {}) {
  const width = options.width ?? 48;
  const depth = options.depth ?? 42;
  const waterY = options.waterY ?? 0;
  const shoreZ = options.shoreZ ?? 2.95;

  const ripples = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0));
  let rippleCursor = 0;
  let currentTime = 0;

  const geometry = new THREE.PlaneGeometry(width, depth, 72, 72);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.ShaderMaterial({
    name: 'WillowLakeWaterShader',
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color(options.shallowColor ?? 0x4ca99a) },
      uDeepColor: { value: new THREE.Color(options.deepColor ?? 0x1a5a60) },
      uFoamColor: { value: new THREE.Color(options.foamColor ?? 0xf9f5e8) },
      uSunColor: { value: new THREE.Color(options.sunColor ?? 0xffe4a8) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.72, -0.52).normalize() },
      uFogColor: { value: new THREE.Color(options.fogColor ?? 0xdfeedf) },
      uFogNear: { value: options.fogNear ?? 16 },
      uFogFar: { value: options.fogFar ?? 44 },
      uShoreZ: { value: shoreZ },
      uRipples: { value: ripples },
    },
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'WillowLakeWater';
  mesh.position.set(0, waterY, -11);

  return {
    mesh,
    waterY,
    getHeight(x, z, time = currentTime) {
      return sampleLakeWaveHeight(x, z, time, waterY);
    },
    addRipple(x, z, intensity = 1.0) {
      ripples[rippleCursor].set(x, z, currentTime, Math.max(0.15, Math.min(1.8, intensity)));
      rippleCursor = (rippleCursor + 1) % MAX_RIPPLES;
    },
    update(time) {
      currentTime = time;
      material.uniforms.uTime.value = time;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
