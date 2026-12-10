import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { interpolate, spring } from "remotion";
import { VAPOR_COLORS, VAPOR_FONT_FAMILY } from "./tokens";

interface Node3D {
  readonly id: string;
  readonly label: string;
  readonly pos: readonly [number, number, number];
  readonly wave: number; // BFS depth 0..3
  readonly isBug?: boolean;
  readonly onTrace?: boolean;
}

interface Edge3D {
  readonly from: string;
  readonly to: string;
  readonly wave: number;
  readonly onTrace?: boolean;
}

// 3D State-Space Lattice for the Two-ATM $50 account model
const NODES_3D: readonly Node3D[] = [
  // Wave 0: Root state
  { id: "root", label: "$50", pos: [0, 2.3, 0], wave: 0, onTrace: true },

  // Wave 1: First action (A checks, B checks, A idle, B idle)
  { id: "a_chk", label: "A reads $50", pos: [-2.4, 0.9, 0.9], wave: 1, onTrace: true },
  { id: "b_chk", label: "B reads $50", pos: [2.4, 0.9, 0.9], wave: 1 },
  { id: "a_wait", label: "A waits", pos: [-1.6, 0.9, -1.8], wave: 1 },
  { id: "b_wait", label: "B waits", pos: [1.6, 0.9, -1.8], wave: 1 },

  // Wave 2: Second interleaved action
  { id: "a_ok", label: "$0 ✓", pos: [-3.8, -0.7, 0.4], wave: 2 },
  { id: "ab_chk", label: "A & B read $50", pos: [0.0, -0.5, 1.8], wave: 2, onTrace: true },
  { id: "b_ok", label: "$0 ✓", pos: [3.8, -0.7, 0.4], wave: 2 },
  { id: "s_back1", label: "$50", pos: [-2.4, -0.7, -2.3], wave: 2 },
  { id: "s_back2", label: "$50", pos: [0.0, -0.7, -2.6], wave: 2 },
  { id: "s_back3", label: "$50", pos: [2.4, -0.7, -2.3], wave: 2 },

  // Wave 3: Terminal / outcome states (including the -$50 invariant violation!)
  { id: "done_a", label: "done", pos: [-4.4, -2.2, -0.3], wave: 3 },
  { id: "safe_mid", label: "$0 ✓", pos: [-1.8, -2.1, 1.3], wave: 3 },
  { id: "bug", label: "-$50  ✗", pos: [0.6, -2.1, 2.4], wave: 3, isBug: true, onTrace: true },
  { id: "done_b", label: "done", pos: [4.4, -2.2, -0.3], wave: 3 },
  { id: "safe_b1", label: "$0 ✓", pos: [-2.1, -2.2, -2.5], wave: 3 },
  { id: "safe_b2", label: "$0 ✓", pos: [2.1, -2.2, -2.5], wave: 3 },
];

const EDGES_3D: readonly Edge3D[] = [
  { from: "root", to: "a_chk", wave: 1, onTrace: true },
  { from: "root", to: "b_chk", wave: 1 },
  { from: "root", to: "a_wait", wave: 1 },
  { from: "root", to: "b_wait", wave: 1 },

  { from: "a_chk", to: "a_ok", wave: 2 },
  { from: "a_chk", to: "ab_chk", wave: 2, onTrace: true },
  { from: "b_chk", to: "ab_chk", wave: 2 },
  { from: "b_chk", to: "b_ok", wave: 2 },
  { from: "a_wait", to: "s_back1", wave: 2 },
  { from: "a_wait", to: "s_back2", wave: 2 },
  { from: "b_wait", to: "s_back2", wave: 2 },
  { from: "b_wait", to: "s_back3", wave: 2 },

  { from: "a_ok", to: "done_a", wave: 3 },
  { from: "ab_chk", to: "safe_mid", wave: 3 },
  { from: "ab_chk", to: "bug", wave: 3, onTrace: true },
  { from: "b_ok", to: "done_b", wave: 3 },
  { from: "s_back1", to: "safe_b1", wave: 3 },
  { from: "s_back2", to: "safe_b1", wave: 3 },
  { from: "s_back2", to: "safe_b2", wave: 3 },
  { from: "s_back3", to: "safe_b2", wave: 3 },
];

interface ThreeHandles {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  nodeMeshes: Map<string, { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }>;
  edgeMeshes: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; edge: Edge3D }[];
  bugRing: THREE.Mesh;
  bugRingMat: THREE.MeshBasicMaterial;
}

export interface StateSpace3DLabels {
  readonly root: string;
  readonly step1: string;
  readonly step2: string;
  readonly bug: string;
  readonly okStatus: string;
  readonly errStatus: string;
}

const DEFAULT_3D_LABELS: StateSpace3DLabels = {
  root: "$50",
  step1: "A reads $50",
  step2: "A & B read $50",
  bug: "-$50  ✗",
  okStatus: "checking balance >= 0",
  errStatus: "violation caught: balance = -$50",
};

/**
 * Deterministic Three.js WebGL 3D State-Space Lattice rendered synchronously
 * per Remotion frame, paired with crisp 3D-projected OpenMono Nerd HUD labels.
 */
export const StateSpace3D: React.FC<{
  width: number;
  height: number;
  localSec: number;
  exploreStartSec: number;
  collisionSec: number;
  traceSec: number;
  fps: number;
  labels?: StateSpace3DLabels;
}> = ({
  width,
  height,
  localSec,
  exploreStartSec,
  collisionSec,
  traceSec,
  fps,
  labels = DEFAULT_3D_LABELS,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handlesRef = useRef<ThreeHandles | null>(null);

  const nodeById = useMemo(
    () => new Map(NODES_3D.map((n) => [n.id, n])),
    [],
  );

  // Initialize Three.js scene synchronously in useLayoutEffect BEFORE frame draw
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);

    // Studio lighting tuned for Vapor's matte obsidian & crisp semantic nodes
    const ambient = new THREE.AmbientLight(0xf2f2f0, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff4ea, 1.5);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe85d2a, 0.75);
    rimLight.position.set(-7, -3, -6);
    scene.add(rimLight);

    // Subtle ground grid in 3D space for crisp depth perception
    const grid = new THREE.GridHelper(14, 14, 0x3b3b38, 0x262624);
    grid.position.y = -3.1;
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.55;
    });
    scene.add(grid);

    // Create 3D nodes
    const sphereGeo = new THREE.IcosahedronGeometry(0.36, 3);
    const bugGeo = new THREE.IcosahedronGeometry(0.46, 3);
    const nodeMeshes = new Map<
      string,
      { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }
    >();

    for (const n of NODES_3D) {
      const mat = new THREE.MeshStandardMaterial({
        color: n.isBug ? 0xd94b3d : n.wave === 0 ? 0xf2f2f0 : 0x2fa36b,
        emissive: n.isBug ? 0xd94b3d : 0x000000,
        emissiveIntensity: 0.25,
        roughness: 0.35,
        metalness: 0.15,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(n.isBug ? bugGeo : sphereGeo, mat);
      mesh.position.set(n.pos[0], n.pos[1], n.pos[2]);
      scene.add(mesh);
      nodeMeshes.set(n.id, { mesh, mat });
    }

    // Create 3D cylindrical edges between connected states
    const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 12);
    const up = new THREE.Vector3(0, 1, 0);
    const edgeMeshes: {
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      edge: Edge3D;
    }[] = [];

    for (const edge of EDGES_3D) {
      const a = nodeById.get(edge.from);
      const b = nodeById.get(edge.to);
      if (!a || !b) continue;
      const vA = new THREE.Vector3(...a.pos);
      const vB = new THREE.Vector3(...b.pos);
      const dir = new THREE.Vector3().subVectors(vB, vA);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(vA, vB).multiplyScalar(0.5);

      const mat = new THREE.MeshStandardMaterial({
        color: 0x6b6b68,
        emissive: 0x000000,
        emissiveIntensity: 0,
        roughness: 0.45,
        transparent: true,
        opacity: 0.75,
      });
      const mesh = new THREE.Mesh(unitCyl, mat);
      mesh.position.copy(mid);
      mesh.quaternion.setFromUnitVectors(up, dir.clone().normalize());
      mesh.userData = { fullLen: len, vA, dir };
      scene.add(mesh);
      edgeMeshes.push({ mesh, mat, edge });
    }

    // Pulsing crimson halo ring around the -$50 bug state
    const ringGeo = new THREE.TorusGeometry(0.62, 0.032, 12, 48);
    const bugRingMat = new THREE.MeshBasicMaterial({
      color: 0xd94b3d,
      transparent: true,
      opacity: 0,
    });
    const bugRing = new THREE.Mesh(ringGeo, bugRingMat);
    const bugNode = nodeById.get("bug")!;
    bugRing.position.set(bugNode.pos[0], bugNode.pos[1], bugNode.pos[2]);
    scene.add(bugRing);

    handlesRef.current = {
      renderer,
      scene,
      camera,
      nodeMeshes,
      edgeMeshes,
      bugRing,
      bugRingMat,
    };

    return () => {
      sphereGeo.dispose();
      bugGeo.dispose();
      unitCyl.dispose();
      ringGeo.dispose();
      renderer.dispose();
      handlesRef.current = null;
    };
  }, [width, height, nodeById]);

  // Compute deterministic camera pose for current frame (used by BOTH WebGL and projected labels)
  const waveTimes = [
    Math.max(0, exploreStartSec - 0.5),
    exploreStartSec + 0.1,
    exploreStartSec + 1.1,
    Math.max(exploreStartSec + 2.1, collisionSec - 0.5),
  ] as const;

  const traceBlend = interpolate(
    localSec,
    [traceSec - 0.15, traceSec + 0.75],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const bugReveal = spring({
    frame: Math.max(0, (localSec - (collisionSec - 0.25)) * fps),
    fps,
    config: { damping: 16, stiffness: 260, mass: 0.7 },
  });

  // Gentle 3D orbital camera that swings cleanly to frame the counterexample path
  const orbitAngle =
    interpolate(localSec, [0, 18], [-0.42, 0.34], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) *
      (1 - traceBlend * 0.65) +
    0.18 * traceBlend;
  const radius = 12.2 - traceBlend * 0.9;
  const camPos = new THREE.Vector3(
    Math.sin(orbitAngle) * radius,
    1.55 - traceBlend * 0.35,
    Math.cos(orbitAngle) * radius,
  );
  const lookTarget = new THREE.Vector3(
    0.15 * traceBlend,
    -0.55 - 0.15 * traceBlend,
    0.55 * traceBlend,
  );

  // Synchronous WebGL render on every frame
  useLayoutEffect(() => {
    const h = handlesRef.current;
    if (!h) return;

    h.camera.aspect = width / height;
    h.camera.position.copy(camPos);
    h.camera.lookAt(lookTarget);
    h.camera.updateProjectionMatrix();
    h.camera.updateMatrixWorld();

    // Animate 3D nodes
    for (const n of NODES_3D) {
      const entry = h.nodeMeshes.get(n.id);
      if (!entry) continue;
      const startT = n.isBug ? collisionSec - 0.25 : waveTimes[n.wave]!;
      const pop = spring({
        frame: Math.max(0, (localSec - startT) * fps),
        fps,
        config: n.isBug
          ? { damping: 14, stiffness: 260, mass: 0.65 }
          : { damping: 22, stiffness: 210, mass: 0.75 },
      });

      const s = Math.max(0.001, pop);
      entry.mesh.scale.setScalar(s);
      entry.mesh.visible = pop > 0.01;

      const dimmed = n.onTrace ? 1 : 1 - traceBlend * 0.78;
      entry.mat.opacity = dimmed;

      if (n.isBug) {
        entry.mat.color.setHex(0xd94b3d);
        entry.mat.emissive.setHex(0xd94b3d);
        entry.mat.emissiveIntensity = 0.45 + Math.sin(localSec * 6) * 0.18;
      } else if (n.onTrace && traceBlend > 0.05) {
        entry.mat.color.setHex(0xe85d2a);
        entry.mat.emissive.setHex(0xe85d2a);
        entry.mat.emissiveIntensity = 0.32 * traceBlend;
      } else if (n.wave === 0) {
        entry.mat.color.setHex(0xf2f2f0);
        entry.mat.emissive.setHex(0x000000);
      } else {
        entry.mat.color.setHex(0x2fa36b);
        entry.mat.emissive.setHex(0x2fa36b);
        entry.mat.emissiveIntensity = 0.12 * dimmed;
      }
    }

    // Animate 3D cylindrical edges
    for (const item of h.edgeMeshes) {
      const startT =
        item.edge.to === "bug"
          ? collisionSec - 0.45
          : waveTimes[item.edge.wave]! - 0.25;
      const grow = interpolate(localSec, [startT, startT + 0.55], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      item.mesh.visible = grow > 0.02;
      if (grow <= 0.02) continue;

      const { fullLen, vA, dir } = item.mesh.userData as {
        fullLen: number;
        vA: THREE.Vector3;
        dir: THREE.Vector3;
      };
      const curLen = fullLen * grow;
      const isTrace = Boolean(item.edge.onTrace) && traceBlend > 0.05;
      const radiusEdge = isTrace ? 0.068 : 0.036;
      item.mesh.scale.set(radiusEdge, curLen, radiusEdge);
      const pos = vA.clone().addScaledVector(dir, grow * 0.5);
      item.mesh.position.copy(pos);

      const dimmed = item.edge.onTrace ? 0.96 : 0.65 * (1 - traceBlend * 0.8);
      item.mat.opacity = dimmed;

      if (item.edge.to === "bug" && localSec >= collisionSec - 0.2) {
        item.mat.color.setHex(0xd94b3d);
        item.mat.emissive.setHex(0xd94b3d);
        item.mat.emissiveIntensity = 0.42;
      } else if (isTrace) {
        item.mat.color.setHex(0xe85d2a);
        item.mat.emissive.setHex(0xe85d2a);
        item.mat.emissiveIntensity = 0.35 * traceBlend;
      } else {
        item.mat.color.setHex(0x5d8d73);
        item.mat.emissive.setHex(0x000000);
        item.mat.emissiveIntensity = 0;
      }
    }

    // Animate crimson halo ring around the bug node
    h.bugRing.visible = bugReveal > 0.05;
    h.bugRing.lookAt(h.camera.position);
    const pulse = 1 + Math.sin(localSec * 5) * 0.12;
    h.bugRing.scale.setScalar(bugReveal * pulse);
    h.bugRingMat.opacity = bugReveal * 0.72;

    h.renderer.render(h.scene, h.camera);
  }, [
    width,
    height,
    localSec,
    exploreStartSec,
    collisionSec,
    traceSec,
    fps,
    camPos,
    lookTarget,
    traceBlend,
    bugReveal,
  ]);

  // Project key counterexample node positions from 3D -> 2D for razor-sharp OpenMono Nerd labels
  const projectedLabels = useMemo(() => {
    const cam = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    cam.position.copy(camPos);
    cam.lookAt(lookTarget);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();

    const keyIds = ["root", "a_chk", "ab_chk", "bug"] as const;
    return keyIds
      .map((id) => {
        const n = nodeById.get(id);
        if (!n) return null;
        const startT = n.isBug ? collisionSec - 0.2 : waveTimes[n.wave]!;
        if (localSec < startT) return null;

        const v = new THREE.Vector3(n.pos[0], n.pos[1], n.pos[2]);
        v.project(cam);
        const sx = (v.x * 0.5 + 0.5) * width;
        const sy = (-v.y * 0.5 + 0.5) * height;
        const opacity = interpolate(localSec, [startT, startT + 0.3], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const labelMap: Record<string, string> = {
          root: labels.root,
          a_chk: labels.step1,
          ab_chk: labels.step2,
          bug: labels.bug,
        };
        return {
          node: { ...n, label: labelMap[n.id] ?? n.label },
          x: sx,
          y: sy,
          opacity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [width, height, camPos, lookTarget, nodeById, localSec, collisionSec, waveTimes, labels]);

  const checkedStates = NODES_3D.filter((n) => {
    const startT = n.isBug ? collisionSec - 0.25 : waveTimes[n.wave]!;
    return localSec >= startT;
  }).length;
  const foundBug = localSec >= collisionSec - 0.1;

  return (
    <div style={{ position: "relative", width, height }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ display: "block", width, height }}
      />

      {/* Crisp 3D-projected OpenMono Nerd node callouts */}
      {projectedLabels.map(({ node, x, y, opacity }) => {
        const isBug = Boolean(node.isBug);
        const color = isBug
          ? VAPOR_COLORS.err
          : traceBlend > 0.15
            ? VAPOR_COLORS.accent
            : VAPOR_COLORS.inkLight;
        return (
          <div
            key={node.id}
            style={{
              position: "absolute",
              left: x + (isBug ? 34 : 26),
              top: y - 18,
              opacity,
              padding: "5px 12px",
              borderRadius: 7,
              background: "rgba(18, 18, 18, 0.86)",
              border: `1.5px solid ${color}`,
              color,
              fontFamily: VAPOR_FONT_FAMILY,
              fontSize: isBug ? 24 : 20,
              fontWeight: 700,
              whiteSpace: "nowrap",
              pointerEvents: "none",
            }}
          >
            {node.label}
          </div>
        );
      })}

      {/* Minimal bottom counter */}
      <div
        style={{
          position: "absolute",
          bottom: 42,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          gap: 24,
          fontFamily: VAPOR_FONT_FAMILY,
          fontSize: 24,
          fontWeight: 700,
          pointerEvents: "none",
        }}
      >
        <span style={{ color: "rgba(242, 242, 240, 0.6)" }}>
          <span style={{ color: VAPOR_COLORS.inkLight }}>{checkedStates}</span>{" "}
          states explored
        </span>
        <span style={{ color: "rgba(242, 242, 240, 0.2)" }}>·</span>
        <span
          style={{
            color: foundBug ? VAPOR_COLORS.err : VAPOR_COLORS.ok,
          }}
        >
          {foundBug ? labels.errStatus : labels.okStatus}
        </span>
      </div>
    </div>
  );
};
