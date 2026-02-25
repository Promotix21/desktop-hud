import React, { useRef, useEffect, useMemo, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { createGlowShaderMaterial } from "./GlowShader";
import { THREE_CONFIG, COLORS } from "@lib/constants";

interface ParticleFieldProps {
  count?: number;
  quality: "high" | "low" | "off";
  onFpsUpdate?: (fps: number) => void;
}

/**
 * GPU-efficient particle field using InstancedMesh.
 * 300 particles (high) or 150 (low) floating slowly.
 * Reacts to data refresh events with brief scatter.
 */
export const ParticleField: React.FC<ParticleFieldProps> = ({
  count,
  quality,
  onFpsUpdate,
}) => {
  const particleCount = count ?? (quality === "high"
    ? THREE_CONFIG.PARTICLE_COUNT_HIGH
    : THREE_CONFIG.PARTICLE_COUNT_LOW);

  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const pointsRef = useRef<THREE.Points | null>(null);
  const isScattering = useRef(false);
  const scatterTimer = useRef(0);

  // FPS tracking
  const fpsFrames = useRef(0);
  const fpsTime = useRef(0);

  // Particle data: positions, sizes, phases, colors
  const { positions, sizes, phases, colors } = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const sz = new Float32Array(particleCount);
    const ph = new Float32Array(particleCount);
    const col = new Float32Array(particleCount * 3);

    const blueColor = new THREE.Color(COLORS.ELECTRIC_BLUE);
    const cyanColor = new THREE.Color(COLORS.CYAN_GREEN);

    for (let i = 0; i < particleCount; i++) {
      // Spread particles across full screen area
      pos[i * 3] = (Math.random() - 0.5) * 80;      // X: -40 to +40
      pos[i * 3 + 1] = (Math.random() - 0.5) * 50;  // Y: -25 to +25
      pos[i * 3 + 2] = (Math.random() - 0.5) * 20;  // Z: -10 to +10

      sz[i] = 0.3 + Math.random() * 1.2;
      ph[i] = Math.random();

      // Mix between blue and cyan colors
      const t = Math.random();
      const c = new THREE.Color().lerpColors(blueColor, cyanColor, t);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    return { positions: pos, sizes: sz, phases: ph, colors: col };
  }, [particleCount]);

  const basePositions = useMemo(() => positions.slice(), [positions]);

  // Listen for data refresh events (scatter particles briefly)
  useEffect(() => {
    const handleRefresh = () => {
      isScattering.current = true;
      scatterTimer.current = 0;
    };

    window.addEventListener("aura:data-refresh", handleRefresh);
    return () => window.removeEventListener("aura:data-refresh", handleRefresh);
  }, []);

  const material = useMemo(() => {
    const mat = createGlowShaderMaterial();
    materialRef.current = mat;
    return mat;
  }, []);

  useFrame((_, delta) => {
    if (!materialRef.current || !pointsRef.current) return;

    // Update time uniform
    materialRef.current.uniforms.uTime.value += delta;

    // FPS tracking
    fpsFrames.current++;
    fpsTime.current += delta;
    if (fpsTime.current >= 1.0) {
      onFpsUpdate?.(fpsFrames.current);
      fpsFrames.current = 0;
      fpsTime.current = 0;
    }

    // Scatter effect — briefly accelerate particles on data refresh
    if (isScattering.current) {
      scatterTimer.current += delta;
      const progress = scatterTimer.current / 1.5;
      if (progress >= 1) {
        isScattering.current = false;
      } else {
        const scatter = Math.sin(progress * Math.PI) * 3;
        const geo = pointsRef.current.geometry;
        const posAttr = geo.attributes.position as THREE.BufferAttribute;

        for (let i = 0; i < particleCount; i++) {
          posAttr.setXYZ(
            i,
            basePositions[i * 3] + (Math.random() - 0.5) * scatter,
            basePositions[i * 3 + 1] + (Math.random() - 0.5) * scatter,
            basePositions[i * 3 + 2]
          );
        }
        posAttr.needsUpdate = true;
      }
    }
  });

  if (quality === "off") return null;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));

  return (
    <points ref={pointsRef} geometry={geometry} material={material} />
  );
};
