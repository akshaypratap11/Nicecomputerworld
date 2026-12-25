"use client";

import * as React from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  RoundedBox,
} from "@react-three/drei";
import * as THREE from "three";

const KEY_ROWS = [
  { z: -0.66, count: 14, depth: 0.068 },
  { z: -0.54, count: 14, depth: 0.095 },
  { z: -0.41, count: 13, depth: 0.095 },
  { z: -0.28, count: 12, depth: 0.095 },
  { z: -0.15, count: 11, depth: 0.095 },
];

function createScreenTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Vibrant electric-blue -> violet -> magenta base gradient
  const base = ctx.createLinearGradient(0, 0, 1280, 800);
  base.addColorStop(0, "#38BDF8");
  base.addColorStop(0.28, "#6366F1");
  base.addColorStop(0.65, "#9333EA");
  base.addColorStop(1, "#EC4899");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 1280, 800);

  // Soft diagonal light ribbons
  ctx.save();
  const ribbon1 = ctx.createLinearGradient(100, 0, 900, 800);
  ribbon1.addColorStop(0, "rgba(255, 255, 255, 0.35)");
  ribbon1.addColorStop(0.5, "rgba(192, 132, 252, 0.18)");
  ribbon1.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = ribbon1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(560, 0);
  ctx.lineTo(960, 800);
  ctx.lineTo(220, 800);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Glowing bokeh orbs
  const orbs = [
    { x: 260, y: 610, r: 220, c0: "rgba(244, 114, 182, 0.72)", c1: "rgba(244, 114, 182, 0)" },
    { x: 1020, y: 620, r: 240, c0: "rgba(34, 211, 238, 0.68)", c1: "rgba(34, 211, 238, 0)" },
    { x: 930, y: 180, r: 260, c0: "rgba(129, 140, 248, 0.55)", c1: "rgba(129, 140, 248, 0)" },
    { x: 180, y: 220, r: 160, c0: "rgba(186, 230, 253, 0.45)", c1: "rgba(186, 230, 253, 0)" },
  ];
  for (const orb of orbs) {
    const g = ctx.createRadialGradient(orb.x, orb.y, 10, orb.x, orb.y, orb.r);
    g.addColorStop(0, orb.c0);
    g.addColorStop(1, orb.c1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 800);
  }

  // Subtle floating 3D-like spheres inside wallpaper
  const smallOrbs = [
    { x: 350, y: 510, r: 26, c0: "#A5F3FC", c1: "#2563EB" },
    { x: 1030, y: 560, r: 34, c0: "#67E8F9", c1: "#0284C7" },
    { x: 840, y: 680, r: 16, c0: "#F9A8D4", c1: "#9333EA" },
  ];
  for (const so of smallOrbs) {
    const sg = ctx.createRadialGradient(
      so.x - so.r * 0.3,
      so.y - so.r * 0.3,
      so.r * 0.1,
      so.x,
      so.y,
      so.r
    );
    sg.addColorStop(0, so.c0);
    sg.addColorStop(1, so.c1);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(so.x, so.y, so.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Minimalist lock screen clock & date
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.shadowColor = "rgba(15, 23, 42, 0.22)";
  ctx.shadowBlur = 18;
  ctx.font = "700 132px Inter, system-ui, -apple-system, sans-serif";
  ctx.fillText("10:15", 760, 355);

  ctx.shadowBlur = 10;
  ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
  ctx.font = "500 28px Inter, system-ui, -apple-system, sans-serif";
  ctx.fillText("Friday, March 8", 760, 405);

  // Small pill widget
  ctx.shadowBlur = 8;
  ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
  ctx.beginPath();
  ctx.roundRect(705, 442, 110, 26, 13);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#312E81";
  ctx.font = "600 12px Inter, system-ui, -apple-system, sans-serif";
  ctx.fillText("NCWORLD", 760, 459);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function Laptop({ still }: { still: boolean }) {
  const screenTexture = React.useMemo(() => createScreenTexture(), []);
  const root = React.useRef<THREE.Group>(null);
  const lid = React.useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!root.current || !lid.current) return;
    const clampedDelta = Math.min(delta, 0.05);
    const open = -1.86;
    lid.current.rotation.x = still
      ? open
      : THREE.MathUtils.damp(lid.current.rotation.x, open, 2.4, clampedDelta);

    const targetY = still ? -0.44 : -0.44 + state.pointer.x * 0.22;
    const targetX = still ? 0.06 : 0.06 - state.pointer.y * 0.08;
    root.current.rotation.y = THREE.MathUtils.damp(
      root.current.rotation.y,
      targetY,
      3,
      clampedDelta
    );
    root.current.rotation.x = THREE.MathUtils.damp(
      root.current.rotation.x,
      targetX,
      3,
      clampedDelta
    );

    if (!still) {
      root.current.position.y =
        -0.46 + Math.sin(state.clock.elapsedTime * 1.4) * 0.035;
    }
  });

  return (
    <group ref={root} position={[0, -0.46, 0]} rotation={[0.06, -0.44, 0]}>
      {/* Main silver aluminum unibody base */}
      <RoundedBox args={[3.14, 0.088, 2.08]} radius={0.036} smoothness={4}>
        <meshStandardMaterial
          color="#DFE2E7"
          metalness={0.82}
          roughness={0.24}
        />
      </RoundedBox>

      {/* Subtle darker bottom rim */}
      <RoundedBox
        args={[3.08, 0.025, 2.02]}
        radius={0.012}
        smoothness={2}
        position={[0, -0.036, 0]}
      >
        <meshStandardMaterial
          color="#B8BDC6"
          metalness={0.78}
          roughness={0.32}
        />
      </RoundedBox>

      {/* Front thumb-scoop notch */}
      <mesh position={[0, 0.04, 1.01]}>
        <boxGeometry args={[0.42, 0.018, 0.07]} />
        <meshStandardMaterial color="#B7BCC5" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Left & right speaker grilles */}
      <mesh position={[-1.39, 0.045, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.16, 0.86]} />
        <meshStandardMaterial color="#7C828D" roughness={0.75} metalness={0.3} />
      </mesh>
      <mesh position={[1.39, 0.045, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.16, 0.86]} />
        <meshStandardMaterial color="#7C828D" roughness={0.75} metalness={0.3} />
      </mesh>

      {/* Side ports (USB-C / audio) on right edge */}
      {[-0.45, -0.26, -0.08].map((zPos, i) => (
        <mesh key={i} position={[1.57, 0.004, zPos]}>
          <boxGeometry args={[0.012, 0.024, i === 2 ? 0.035 : 0.085]} />
          <meshStandardMaterial color="#181A1F" roughness={0.5} metalness={0.4} />
        </mesh>
      ))}

      {/* Recessed keyboard well */}
      <RoundedBox
        args={[2.56, 0.012, 0.96]}
        radius={0.006}
        smoothness={2}
        position={[0, 0.041, -0.34]}
      >
        <meshStandardMaterial color="#242730" roughness={0.78} metalness={0.15} />
      </RoundedBox>

      {/* Detailed chiclet keycaps */}
      <group position={[0, 0.049, 0]}>
        {KEY_ROWS.map((row, rowIdx) => {
          const totalWidth = 2.44;
          const gap = 0.022;
          const keyWidth = (totalWidth - gap * (row.count - 1)) / row.count;
          const startX = -totalWidth / 2 + keyWidth / 2;
          return Array.from({ length: row.count }).map((_, colIdx) => {
            // Skip center keys on bottom row where spacebar sits
            if (rowIdx === 4 && colIdx >= 3 && colIdx <= 7) {
              return null;
            }
            // Subtle blue accent keycap matching reference
            const isBlueAccent = rowIdx === 2 && colIdx === 2;
            return (
              <mesh
                key={`${rowIdx}-${colIdx}`}
                position={[startX + colIdx * (keyWidth + gap), 0, row.z]}
              >
                <boxGeometry args={[keyWidth, 0.011, row.depth]} />
                <meshStandardMaterial
                  color={isBlueAccent ? "#4F6DF5" : "#2D313B"}
                  roughness={0.55}
                  metalness={0.12}
                />
              </mesh>
            );
          });
        })}
        {/* Spacebar */}
        <mesh position={[-0.02, 0, -0.15]}>
          <boxGeometry args={[1.08, 0.011, 0.095]} />
          <meshStandardMaterial color="#2D313B" roughness={0.55} metalness={0.12} />
        </mesh>
      </group>

      {/* Large glass Force-Touch trackpad */}
      <RoundedBox
        args={[1.08, 0.008, 0.66]}
        radius={0.004}
        smoothness={2}
        position={[0, 0.042, 0.56]}
      >
        <meshStandardMaterial
          color="#CFD3DA"
          metalness={0.45}
          roughness={0.28}
        />
      </RoundedBox>

      {/* Slim dark hinge clutch */}
      <mesh position={[0, 0.048, -1.0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.028, 0.028, 2.04, 16]} />
        <meshStandardMaterial color="#1E2026" metalness={0.55} roughness={0.45} />
      </mesh>

      {/* Display lid */}
      <group
        ref={lid}
        position={[0, 0.05, -1.03]}
        rotation={[still ? -1.86 : -1.35, 0, 0]}
      >
        {/* Aluminum back cover */}
        <RoundedBox
          args={[3.14, 0.042, 2.06]}
          radius={0.02}
          smoothness={4}
          position={[0, 0.026, 1.03]}
        >
          <meshStandardMaterial
            color="#E1E4E9"
            metalness={0.85}
            roughness={0.22}
          />
        </RoundedBox>

        {/* Glossy black glass bezel */}
        <mesh position={[0, 0.004, 1.03]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.04, 1.97]} />
          <meshStandardMaterial
            color="#0B0C10"
            roughness={0.18}
            metalness={0.45}
          />
        </mesh>

        {/* Top webcam dot */}
        <mesh position={[0, 0.003, 1.97]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.018, 16]} />
          <meshStandardMaterial color="#1E293B" roughness={0.2} metalness={0.8} />
        </mesh>

        {/* Vibrant Retina display */}
        <mesh position={[0, 0.002, 1.01]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.9, 1.82]} />
          {screenTexture ? (
            <meshBasicMaterial map={screenTexture} toneMapped={false} />
          ) : (
            <meshStandardMaterial color="#4F46E5" roughness={0.18} metalness={0.2} />
          )}
        </mesh>
      </group>
    </group>
  );
}

export default function Laptop3D() {
  const still = React.useSyncExternalStore(
    (cb) => {
      if (typeof window === "undefined") return () => {};
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true
  );

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0.15, 1.95, 5.95], fov: 33 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ camera }) => camera.lookAt(0, 0.22, 0)}
      aria-label="Interactive 3D laptop model"
      role="img"
    >
      {/* Procedural studio reflections — zero external network requests */}
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#ffffff"
            scale={[10, 5, 1]}
            position={[0, 5, 2]}
          />
          <Lightformer
            form="rect"
            intensity={1.3}
            color="#E0E7FF"
            scale={[8, 4, 1]}
            position={[-6, 2, 4]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#FCE7F3"
            scale={[8, 4, 1]}
            position={[6, 2, 2]}
          />
        </group>
      </Environment>

      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 6, 5]} intensity={1.45} color="#ffffff" />
      <directionalLight position={[-4, 3, -2]} intensity={0.6} color="#E0E7FF" />

      <Laptop still={still} />

      <ContactShadows
        position={[0, -0.56, 0]}
        opacity={0.28}
        blur={2.6}
        scale={7}
        resolution={256}
        frames={1}
      />
    </Canvas>
  );
}
