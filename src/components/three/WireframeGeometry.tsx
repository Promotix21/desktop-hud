import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface WireframeGeometryProps {
  quality: "high" | "low" | "off";
}

/**
 * Rotating wireframe geometric shapes (icosahedron + torus knot).
 * Positioned deep in the background for ambient visual interest.
 */
export const WireframeGeometry: React.FC<WireframeGeometryProps> = ({ quality }) => {
  const icoRef = useRef<THREE.LineSegments>(null);
  const torusRef = useRef<THREE.LineSegments>(null);

  useFrame((_, delta) => {
    if (quality === "off") return;

    if (icoRef.current) {
      icoRef.current.rotation.y += delta * 0.0008;
      icoRef.current.rotation.x += delta * 0.0005;
    }
    if (torusRef.current && quality === "high") {
      torusRef.current.rotation.y -= delta * 0.0006;
      torusRef.current.rotation.z += delta * 0.0004;
    }
  });

  if (quality === "off") return null;

  const wireColor = "#0A84FF";
  const wireOpacity = 0.12;

  const icoGeo = new THREE.IcosahedronGeometry(8, 1);
  const torusGeo = new THREE.TorusKnotGeometry(5, 1.5, 80, 12);
  const wireMat = new THREE.LineBasicMaterial({
    color: wireColor,
    transparent: true,
    opacity: wireOpacity,
  });

  const icoEdges = new THREE.EdgesGeometry(icoGeo);
  const torusEdges = new THREE.EdgesGeometry(torusGeo);

  return (
    <group>
      {/* Icosahedron — center-left deep background */}
      <lineSegments
        ref={icoRef}
        geometry={icoEdges}
        material={wireMat}
        position={[-15, 2, -18]}
      />

      {/* Torus knot — center-right deep background */}
      {quality === "high" && (
        <lineSegments
          ref={torusRef}
          geometry={torusEdges}
          material={wireMat}
          position={[15, -2, -22]}
        />
      )}
    </group>
  );
};
