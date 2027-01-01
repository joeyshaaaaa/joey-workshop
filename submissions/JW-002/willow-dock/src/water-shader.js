import * as THREE from 'three';

const MAX_RIPPLES = 8;

/**
 * Shared wave elevation equation evaluated identically in JS (for bobber/lily-pad buoyancy)
 * and GLSL vertex shader (for water surface mesh), keeping bobber-water contact exact.
 */
export function sampleLakeWaveHeight(x, z, time, baseY = 0) {
  const w1 = Math.sin(x * 0.65 + time * 1.15) * 0.017;
  const w2 = Math.cos(z * 0.82 - time * 0.92) * 0.014;
  const w3 = Math.sin((x * 0.45 - z * 0.55) * 1.35 + time * 1.65) * 0.008;
  return baseY + w1 + w2 + w3;
}

const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying float vWaveH;

  float sampleWave(vec2 xz, float t) {
    float w1 = sin(xz.x * 0.65 + t * 1.15) * 0.017;
    float w2 = cos(xz.y * 0.82 - t * 0.92) * 0.014;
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
  uniform vec3 uMidColor;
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
    vec2 a = p * 1.18 + vec2(t * 0.17, -t * 0.12);
    vec2 b = p * 1.72 + vec2(-t * 0.14, t * 0.19);
    float c1 = sin(a.x + sin(a.y * 1.35)) * cos(a.y + cos(a.x * 1.15));
    float c2 = sin(b.x * 1.25 - cos(b.y)) * cos(b.y * 1.12 + sin(b.x));
    return smoothstep(0.36, 0.96, 0.52 + 0.32 * (c1 + c2));
  }

  void main() {
    vec2 xz = vWorldPos.xz;

    // Clear cerulean-blue three-stop lake depth gradient (crystal aqua shore -> azure mid -> sapphire far)
    float shoreDist = clamp((uShoreZ - xz.y) / 14.0, 0.0, 1.0);
    float radialFade = clamp(length(xz * vec2(0.052, 0.042)), 0.0, 1.0);
    float depthFactor = clamp(shoreDist * 0.82 + radialFade * 0.3, 0.0, 1.0);

    vec3 nearMid = mix(uShallowColor, uMidColor, smoothstep(0.0, 0.48, depthFactor));
    vec3 baseCol = mix(nearMid, uDeepColor, smoothstep(0.38, 1.0, depthFactor));

    // Sunlit shimmering aqua-blue caustics in shallow & mid lake
    float caustics = causticPattern(xz * 0.86, uTime);
    baseCol += vec3(0.55, 0.88, 1.0) * caustics * (0.16 * (1.0 - depthFactor * 0.55));

    // Analytic soft normal from wave derivatives + subtle micro-ripples + interactive rings
    float microX = cos(xz.x * 3.1 + xz.y * 2.2 + uTime * 2.1) * 0.014;
    float microZ = sin(xz.y * 3.4 - xz.x * 1.9 + uTime * 1.8) * 0.014;
    float dHx = cos(xz.x * 0.65 + uTime * 1.15) * 0.017 * 0.65 + microX;
    float dHz = -sin(xz.y * 0.82 - uTime * 0.92) * 0.014 * 0.82 + microZ;
    float rippleFoam = 0.0;

    for (int i = 0; i < ${MAX_RIPPLES}; i++) {
      vec4 rp = uRipples[i];
      if (rp.w > 0.001) {
        float age = uTime - rp.z;
        if (age >= 0.0 && age < 2.6) {
          vec2 delta = xz - rp.xy;
          float dist = length(delta);
          float speed = 1.48 + rp.w * 0.45;
          float radius = age * speed;
          float band = exp(-pow((dist - radius) * 5.4, 2.0));
          float ring2 = exp(-pow((dist - max(0.0, radius - 0.30)) * 6.2, 2.0)) * 0.4;
          float fade = (1.0 - smoothstep(0.15, 2.35, age)) * rp.w;
          float wave = sin((dist - radius) * 20.0) * (band + ring2) * fade;
          vec2 dir = dist > 0.001 ? delta / dist : vec2(0.0);
          dHx += dir.x * wave * 0.22;
          dHz += dir.y * wave * 0.22;
          rippleFoam += (band * 0.62 + ring2 * 0.32) * fade;
        }
      }
    }

    vec3 N = normalize(vec3(-dHx * 2.5, 1.0, -dHz * 2.5));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);

    // Clear summer blue sky Fresnel reflection + sunlit diamond water sparkles
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.1);
    vec3 skyReflect = vec3(0.75, 0.91, 1.0);
    vec3 col = mix(baseCol, skyReflect, clamp(fresnel * 0.52, 0.0, 0.56));

    float spec = pow(max(dot(N, H), 0.0), 86.0);
    float sparkle = pow(max(dot(N, H), 0.0), 28.0) * 0.14;
    col += uSunColor * (spec * 0.9 + sparkle);

    // Crisp airy shoreline & ripple foam
    float shoreLine = 1.0 - smoothstep(0.0, 0.72, abs(uShoreZ - xz.y) + sin(xz.x * 2.6 + uTime * 1.4) * 0.12);
    float foam = clamp(rippleFoam * 0.65 + shoreLine * 0.38, 0.0, 0.8);
    col = mix(col, uFoamColor, foam);

    // Gentle sunlit crest brightening
    col += vec3(0.04, 0.08, 0.11) * smoothstep(0.008, 0.036, vWaveH);

    // Distance atmospheric sky-blue mist
    float camDist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(uFogNear, uFogFar, camDist);
    col = mix(col, uFogColor, fogFactor);

    // Slightly clearer near shore so 3D swimming fish beneath the blue water read vividly!
    float alpha = mix(0.79, 0.93, smoothstep(0.0, 0.55, depthFactor));
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Creates a luminous storybook azure-blue lake water surface with synchronized wave height
 * and a pool of 8 GPU ripple rings driven by bobber splashdowns, nibbles, fish thrashing,
 * and distant leaping lake fish.
 */
export function createLakeWater(options = {}) {
  const width = options.width ?? 64;
  const depth = options.depth ?? 54;
  const waterY = options.waterY ?? 0;
  const shoreZ = options.shoreZ ?? 2.95;

  const ripples = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0));
  let rippleCursor = 0;
  let currentTime = 0;

  const geometry = new THREE.PlaneGeometry(width, depth, 78, 78);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.ShaderMaterial({
    name: 'WillowLakeWaterShader',
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color(options.shallowColor ?? 0x4cc4f0) },
      uMidColor: { value: new THREE.Color(options.midColor ?? 0x1d86cc) },
      uDeepColor: { value: new THREE.Color(options.deepColor ?? 0x115294) },
      uFoamColor: { value: new THREE.Color(options.foamColor ?? 0xf4fbff) },
      uSunColor: { value: new THREE.Color(options.sunColor ?? 0xfff2c6) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.72, -0.52).normalize() },
      uFogColor: { value: new THREE.Color(options.fogColor ?? 0xd6edf9) },
      uFogNear: { value: options.fogNear ?? 18 },
      uFogFar: { value: options.fogFar ?? 48 },
      uShoreZ: { value: shoreZ },
      uRipples: { value: ripples },
    },
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'WillowLakeWater';
  mesh.renderOrder = 2;
  mesh.position.set(0, waterY, -13);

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
