import * as THREE from "three";

/**
 * Custom ShaderMaterial for particle glow effect.
 * Uses GLSL — avoids post-processing for performance.
 */
export function createGlowShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0x0a84ff) },
      uSecondaryColor: { value: new THREE.Color(0x00d4aa) },
      uTime: { value: 0 },
      uOpacity: { value: 0.7 },
      uSize: { value: 2.5 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;

      uniform float uTime;
      uniform float uSize;

      varying float vPhase;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vPhase = aPhase;
        vColor = aColor;

        // Gentle floating motion
        vec3 pos = position;
        pos.y += sin(uTime * 0.3 + aPhase * 6.28) * 0.5;
        pos.x += cos(uTime * 0.2 + aPhase * 3.14) * 0.3;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        // Size attenuation — particles closer to camera appear larger
        float dist = length(mvPosition.xyz);
        gl_PointSize = max(1.0, uSize * aSize * (300.0 / dist));

        // Alpha based on distance for depth effect
        vAlpha = smoothstep(40.0, 5.0, dist);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;

      varying float vPhase;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        // Circular point with soft glow falloff
        vec2 center = gl_PointCoord - vec2(0.5);
        float dist = length(center);

        if (dist > 0.5) discard;

        // Glow — bright core, soft falloff
        float glow = 1.0 - smoothstep(0.0, 0.5, dist);
        glow = pow(glow, 1.5);

        // Subtle pulse
        float pulse = 0.85 + 0.15 * sin(uTime * 1.5 + vPhase * 6.28);

        gl_FragColor = vec4(vColor, glow * uOpacity * vAlpha * pulse);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Creates a wireframe glow material for geometric shapes.
 */
export function createWireframeMaterial(color: string = "#0A84FF", opacity = 0.15): THREE.LineBasicMaterial {
  return new THREE.LineBasicMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
  });
}
