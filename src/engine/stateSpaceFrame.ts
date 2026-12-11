interface Node3D {
  readonly id: string;
  readonly label: string;
  readonly pos: readonly [number, number, number];
  readonly wave: number; // BFS depth 0..3
  readonly isBug?: boolean;
  readonly onTrace?: boolean;
}

export interface Edge3D {
  readonly from: string;
  readonly to: string;
  readonly wave: number;
  readonly onTrace?: boolean;
}

// 3D State-Space Lattice for the Two-ATM $50 account model
export const NODES_3D: readonly Node3D[] = [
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

export const EDGES_3D: readonly Edge3D[] = [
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

export interface StateSpace3DLabels {
  readonly root: string;
  readonly step1: string;
  readonly step2: string;
  readonly bug: string;
  readonly okStatus: string;
  readonly errStatus: string;
}

export const DEFAULT_3D_LABELS: StateSpace3DLabels = {
  root: "$50",
  step1: "A reads $50",
  step2: "A & B read $50",
  bug: "-$50  ✗",
  okStatus: "checking balance >= 0",
  errStatus: "violation caught: balance = -$50",
};


// The counter, text alternative and WebGL callouts share the scene's narrated clock.
const calloutLabels = { root: "root", a_chk: "step1", ab_chk: "step2", bug: "bug" } as const;
const calloutNodes = NODES_3D.flatMap(node => {
  const label = Object.entries(calloutLabels).find(([id]) => id === node.id)?.[1];
  return label ? [{ node, label }] : [];
});

export function stateSpaceFrame(localSec: number, exploreStartSec: number, collisionSec: number, labels: StateSpace3DLabels) {
  const waveTimes = [
    Math.max(0, exploreStartSec - 0.5),
    exploreStartSec + 0.1,
    exploreStartSec + 1.1,
    Math.max(exploreStartSec + 2.1, collisionSec - 0.5),
  ];
  const nodeStart = (node: Node3D) => node.isBug ? collisionSec - 0.25 : waveTimes[node.wave]!;
  const callouts = calloutNodes.flatMap(({ node, label }) => {
    const startSec = node.isBug ? collisionSec - 0.2 : nodeStart(node);
    return localSec >= startSec ? [{ node, text: labels[label], startSec }] : [];
  });
  const foundBug = localSec >= collisionSec - 0.1;
  return {
    waveTimes, nodeStart, callouts, foundBug,
    checkedStates: NODES_3D.filter(node => localSec >= nodeStart(node)).length,
    status: foundBug ? labels.errStatus : labels.okStatus,
  };
}
