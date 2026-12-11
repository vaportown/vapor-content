import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { interpolate, spring } from "remotion";
import { VAPOR_COLORS, VAPOR_FONT_FAMILY } from "./tokens";

import { DEFAULT_3D_LABELS, EDGES_3D, NODES_3D, stateSpaceFrame, type Edge3D, type StateSpace3DLabels } from "./stateSpaceFrame";
export type { StateSpace3DLabels } from "./stateSpaceFrame";

interface ThreeHandles {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  nodeMeshes: Map<string, { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }>;
  edgeMeshes: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; edge: Edge3D }[];
  bugRing: THREE.Mesh;
  bugRingMat: THREE.MeshBasicMaterial;
}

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
  const sceneFrame = useMemo(() => stateSpaceFrame(localSec, exploreStartSec, collisionSec, labels),
    [localSec, exploreStartSec, collisionSec, labels]);
  const { waveTimes, checkedStates, foundBug } = sceneFrame;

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
      const startT = sceneFrame.nodeStart(n);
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
    sceneFrame,
  ]);

  // Project key counterexample node positions from 3D -> 2D for razor-sharp OpenMono Nerd labels
  const projectedLabels = useMemo(() => {
    const cam = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    cam.position.copy(camPos);
    cam.lookAt(lookTarget);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();

    return sceneFrame.callouts.map(({ node: n, text, startSec: startT }) => {
      const v = new THREE.Vector3(n.pos[0], n.pos[1], n.pos[2]);
      v.project(cam);
      const sx = (v.x * 0.5 + 0.5) * width;
      const sy = (-v.y * 0.5 + 0.5) * height;
      const opacity = interpolate(localSec, [startT, startT + 0.3], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      return {
        node: { ...n, label: text },
        x: sx,
        y: sy,
        opacity,
      };
    });
  }, [width, height, camPos, lookTarget, localSec, sceneFrame]);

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
          {sceneFrame.status}
        </span>
      </div>
    </div>
  );
};
