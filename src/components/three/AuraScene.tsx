import React, { useState, useCallback, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { ParticleField } from "./ParticleField";
import { WireframeGeometry } from "./WireframeGeometry";
import { useSettingsStore } from "@stores/settingsStore";
import { THREE_CONFIG } from "@lib/constants";

type Quality = "high" | "low" | "off";

/**
 * AuraScene — React Three Fiber canvas for ambient background.
 * Renders behind all HUD panels via CSS z-index.
 * Auto-degrades quality based on FPS monitoring.
 */
export const AuraScene: React.FC = () => {
  const { threeJsEnabled, particleCount } = useSettingsStore();
  const [quality, setQuality] = useState<Quality>("high");

  // Track consecutive low-fps seconds
  const lowFpsCount = React.useRef(0);
  const medFpsCount = React.useRef(0);

  const handleFpsUpdate = useCallback((fps: number) => {
    if (fps < THREE_CONFIG.FPS_THRESHOLD_DISABLE) {
      lowFpsCount.current++;
      if (lowFpsCount.current >= 5) {
        setQuality("off");
      }
    } else if (fps < THREE_CONFIG.FPS_THRESHOLD_REDUCE) {
      medFpsCount.current++;
      lowFpsCount.current = 0;
      if (medFpsCount.current >= 5 && quality === "high") {
        setQuality("low");
      }
    } else {
      lowFpsCount.current = 0;
      medFpsCount.current = 0;
    }
  }, [quality]);

  // Listen for manual quality override
  useEffect(() => {
    if (!threeJsEnabled) {
      setQuality("off");
    } else if (quality === "off" && threeJsEnabled) {
      setQuality("high");
    }
  }, [threeJsEnabled]);

  if (!threeJsEnabled || quality === "off") {
    return null;
  }

  return (
    <div
      className="click-through"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 25], fov: 70 }}
        gl={{
          alpha: true,
          antialias: false,  // Performance: disable AA for 300+ particles
          powerPreference: "default",
        }}
        style={{ background: "transparent" }}
        dpr={Math.min(window.devicePixelRatio, 1.5)}  // Cap DPR for performance
      >
        <ambientLight intensity={0.1} />

        <ParticleField
          count={particleCount}
          quality={quality}
          onFpsUpdate={handleFpsUpdate}
        />

        <WireframeGeometry quality={quality} />
      </Canvas>
    </div>
  );
};
