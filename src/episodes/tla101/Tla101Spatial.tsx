import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CodeBlock } from "../../engine/CodeBlock";
import {
  EditorialTimeline,
  type TimelineMilestone,
} from "../../engine/EditorialCard";
import {
  LivingDotField,
  type DotPulseEvent,
} from "../../engine/LivingDotField";
import {
  MOOD_COLORS,
  computeSpatialCamera,
  type SpatialStationSpec,
} from "../../engine/SpatialCamera";
import { StateSpace3D } from "../../engine/StateSpace3D";
import { TemporalCaptions } from "../../engine/TemporalCaptions";
import { VaporMark } from "../../engine/brand";
import { useVaporFonts } from "../../engine/fonts";
import {
  getStationStart,
  getWordTime,
  type NarrationManifest,
} from "../../engine/timing";
import {
  VAPOR_COLORS,
  VAPOR_FONT_FAMILY,
  VAPOR_SPRINGS,
} from "../../engine/tokens";
import {
  TlaAdvancedGrid,
  TlaBehaviorTrace,
  TlaPracticeStack,
  TlaStateMachineDiagram,
} from "./TlaFormalDiagrams";
import rawNarration from "./narration.generated.json";

const STAGE_W = 1920;
const STAGE_H = 1080;

const NARRATION = rawNarration as unknown as NarrationManifest;
export const TLA101_FPS = NARRATION.fps;
export const TLA101_FRAMES = NARRATION.totalFrames;

const STATIONS: readonly SpatialStationSpec[] = [
  { id: "hook", x: 0, y: 0, mood: MOOD_COLORS.ivory },
  { id: "history", x: 2300, y: 0, mood: MOOD_COLORS.accent },
  { id: "behaviors", x: 4600, y: 0, mood: MOOD_COLORS.warn },
  { id: "vapor_spec", x: 4600, y: 1360, mood: MOOD_COLORS.accent },
  { id: "state_machine", x: 2300, y: 1360, mood: MOOD_COLORS.ok },
  { id: "explorer3d", x: 0, y: 1360, mood: MOOD_COLORS.err },
  { id: "practice", x: 0, y: 2720, mood: MOOD_COLORS.ok },
  { id: "advanced", x: 2300, y: 2720, mood: MOOD_COLORS.accent },
  { id: "outro", x: 4600, y: 2720, mood: MOOD_COLORS.ivory },
];

const BY_ID = Object.fromEntries(STATIONS.map((s) => [s.id, s])) as Record<
  string,
  SpatialStationSpec
>;

const VAPOR_POOL_LEASE_LINES = [
  "------------------------ MODULE PoolLease ------------------------",
  "VARIABLES now, next_token, leases, readiness",
  "",
  "Init == /\\ now = 0  /\\ next_token = 1  /\\ leases = {}",
  '        /\\ readiness = [a \\in Accounts |-> "ready"]',
  "",
  "AcquireLease(s, h, a) ==",
  '    /\\ readiness[a] = "ready"',
  "    /\\ ~\\E l \\in leases : l.session = s",
  "    /\\ next_token' = next_token + 1",
  "    /\\ leases' = leases \\cup {[token |-> next_token, session |-> s]}",
  "",
  "Spec == Init /\\ [][Next]_vars   \\* actions or stuttering steps",
  "",
  "NoDoubleLease ==",
  "    \\A l1, l2 \\in leases :",
  "        (l1 # l2) => (l1.token # l2.token /\\ l1.session # l2.session)",
] as const;

const HookStation: React.FC<{ timeSec: number; fps: number }> = ({
  timeSec,
  fps,
}) => {
  const tGreen = getWordTime(NARRATION, "hook", "green", 1.8);
  const tBreaks = getWordTime(NARRATION, "hook", "breaks", 3.2);
  const tTla = getWordTime(NARRATION, "hook", "tla+", 10.2);

  const titleEnter = spring({
    frame: Math.max(0, timeSec * fps),
    fps,
    config: VAPOR_SPRINGS.calm,
  });
  const happyPath = interpolate(timeSec, [tGreen - 0.4, tGreen + 1.4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const branchesReveal = interpolate(
    timeSec,
    [tBreaks - 0.3, tBreaks + 1.5],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const scanAll = interpolate(timeSec, [tTla - 0.1, tTla + 2.2], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const branches = [
    { d: "M 220 190 C 380 190, 460 75, 760 55", endX: 760, endY: 55 },
    { d: "M 480 190 C 620 190, 720 100, 1020 82", endX: 1020, endY: 82 },
    { d: "M 220 190 C 400 190, 500 310, 820 325", endX: 820, endY: 325 },
    {
      d: "M 480 190 C 660 190, 760 305, 1140 330",
      endX: 1140,
      endY: 330,
      isBug: true,
    },
    { d: "M 740 190 C 880 190, 960 112, 1220 104", endX: 1220, endY: 104 },
    { d: "M 740 190 C 900 190, 980 278, 1240 272", endX: 1240, endY: 272 },
  ];

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        paddingTop: 95,
        gap: 32,
      }}
    >
      <div
        style={{
          fontSize: 148,
          fontWeight: 700,
          letterSpacing: "-0.05em",
          lineHeight: 1,
          color: VAPOR_COLORS.inkLight,
          opacity: titleEnter,
          transform: `translateY(${(1 - titleEnter) * 20}px)`,
        }}
      >
        TLA<span style={{ color: VAPOR_COLORS.accent }}>+</span>{" "}
        <span
          style={{
            fontSize: 56,
            fontWeight: 400,
            color: VAPOR_COLORS.inkLightMuted,
          }}
        >
          101
        </span>
      </div>

      <svg width={1380} height={380} viewBox="0 0 1380 380" style={{ overflow: "visible" }}>
        {branches.map((b, idx) => {
          const p = interpolate(
            branchesReveal,
            [idx * 0.08, idx * 0.08 + 0.55],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          );
          if (p <= 0.01) return null;
          const isBug = Boolean(b.isBug);
          const litByTla = scanAll > idx * 0.14;
          const stroke = isBug
            ? VAPOR_COLORS.err
            : litByTla
              ? VAPOR_COLORS.accent
              : "rgba(242, 242, 240, 0.18)";
          return (
            <g key={idx}>
              <path
                d={b.d}
                fill="none"
                stroke={stroke}
                strokeWidth={isBug ? 3 : litByTla ? 2.5 : 2}
                strokeDasharray="720"
                strokeDashoffset={720 * (1 - p)}
              />
              {p > 0.9 && !isBug && (
                <circle
                  cx={b.endX}
                  cy={b.endY}
                  r={litByTla ? 7.5 : 5.5}
                  fill={litByTla ? VAPOR_COLORS.accent : "rgba(242, 242, 240, 0.28)"}
                />
              )}
              {isBug && p > 0.9 && (
                <g transform={`translate(${b.endX}, ${b.endY})`}>
                  <circle r={22} fill="rgba(217, 75, 61, 0.22)" />
                  <circle r={10} fill={VAPOR_COLORS.err} />
                  <text x={22} y={7} fill={VAPOR_COLORS.err} fontSize={22} fontWeight={700}>
                    3 a.m. outage
                  </text>
                </g>
              )}
            </g>
          );
        })}

        <line
          x1={100}
          y1={190}
          x2={100 + 1060 * happyPath}
          y2={190}
          stroke={VAPOR_COLORS.ok}
          strokeWidth={4}
          strokeLinecap="round"
        />

        {[100, 480, 820, 1160].map((cx, i) =>
          happyPath >= i * 0.28 ? (
            <g key={cx} transform={`translate(${cx}, 190)`}>
              <circle r={11} fill="#121212" stroke={VAPOR_COLORS.ok} strokeWidth={3.5} />
              {i === 3 && (
                <text x={24} y={7} fill={VAPOR_COLORS.ok} fontSize={22} fontWeight={700}>
                  tests green ✓
                </text>
              )}
            </g>
          ) : null,
        )}
      </svg>
    </div>
  );
};

export const Tla101SpatialComposition: React.FC = () => {
  useVaporFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;

  const { camX, camY, zoom, moodColor, focalWorld } = computeSpatialCamera(
    NARRATION,
    STATIONS,
    timeSec,
    fps,
    STAGE_W,
    STAGE_H,
  );

  const tStateMachine = getStationStart(NARRATION, "state_machine");
  const tExplorer3d = getStationStart(NARRATION, "explorer3d");
  const tPractice = getStationStart(NARRATION, "practice");
  const tOutro = getStationStart(NARRATION, "outro");

  const tInitWord = getWordTime(NARRATION, "vapor_spec", "init", 4.5);
  const tAcqWord = getWordTime(NARRATION, "vapor_spec", "acquirelease", 10.0);
  const tSpecWord = getWordTime(NARRATION, "vapor_spec", "spec", 16.5);
  const tInvWord = getWordTime(NARRATION, "vapor_spec", "nodoublelease", 22.0);

  let codeFocus: readonly [number, number] | null = null;
  let codeFocusColor: string = VAPOR_COLORS.accent;
  if (timeSec >= tInvWord - 0.2) {
    codeFocus = [15, 17];
    codeFocusColor = VAPOR_COLORS.ok;
  } else if (timeSec >= tSpecWord - 0.2) {
    codeFocus = [13, 13];
    codeFocusColor = VAPOR_COLORS.warn;
  } else if (timeSec >= tAcqWord - 0.2) {
    codeFocus = [7, 11];
    codeFocusColor = VAPOR_COLORS.accent;
  } else if (timeSec >= tInitWord - 0.2) {
    codeFocus = [4, 5];
    codeFocusColor = VAPOR_COLORS.ok;
  }

  const t3dExplore = getWordTime(NARRATION, "explorer3d", "explores", 1.5);
  const t3dCollision = getWordTime(NARRATION, "explorer3d", "collision", 8.5);
  const t3dTrace = getWordTime(NARRATION, "explorer3d", "counterexample", 13.0);
  const show3D = timeSec >= tExplorer3d - 1.2 && timeSec <= tPractice + 1.4;

  const historyMilestones: readonly TimelineMilestone[] = useMemo(
    () => [
      {
        year: "1977",
        title: "Amir Pnueli",
        detail: "Introduces temporal logic for reasoning about concurrent programs.",
        color: VAPOR_COLORS.inkLight,
        image: "media/tla101/amir-pnueli.jpg",
        objectPosition: "58% 18%",
        startSec: getWordTime(NARRATION, "history", "1977", 0.5),
      },
      {
        year: "1994",
        title: "Leslie Lamport",
        detail: "Publishes TLA — The Temporal Logic of Actions (Turing Award, 2013).",
        color: VAPOR_COLORS.accent,
        image: "media/tla101/leslie-lamport.jpg",
        objectPosition: "50% 24%",
        startSec: getWordTime(NARRATION, "history", "1994", 7.0),
      },
      {
        year: "1999",
        title: "TLC Model Checker",
        detail: "Exhaustive state-space search turns TLA+ specs into runnable verifiers.",
        color: VAPOR_COLORS.warn,
        image: "media/tla101/early-computer.jpg",
        objectPosition: "50% 50%",
        startSec: getWordTime(NARRATION, "history", "1999", 14.0),
      },
      {
        year: "2014",
        title: "AWS Proof Paper",
        detail: "Catches a 35-step DynamoDB bug before launch; S3 & EBS adopt TLA+.",
        color: VAPOR_COLORS.ok,
        image: "media/tla101/server-datacenter.jpg",
        objectPosition: "50% 45%",
        startSec: getWordTime(NARRATION, "history", "2014", 20.0),
      },
    ],
    [],
  );

  const dotPulses: readonly DotPulseEvent[] = useMemo(
    () => [
      {
        x: BY_ID.hook!.x + STAGE_W * 0.5,
        y: BY_ID.hook!.y + STAGE_H * 0.54,
        triggerSec: getWordTime(NARRATION, "hook", "tla+", 10.2),
        color: MOOD_COLORS.accent,
        strength: 0.95,
      },
      {
        x: BY_ID.vapor_spec!.x + STAGE_W * 0.5,
        y: BY_ID.vapor_spec!.y + STAGE_H * 0.55,
        triggerSec: tInvWord,
        color: MOOD_COLORS.ok,
        strength: 0.95,
      },
      {
        x: BY_ID.state_machine!.x + STAGE_W * 0.5,
        y: BY_ID.state_machine!.y + STAGE_H * 0.72,
        triggerSec: getWordTime(NARRATION, "state_machine", "rejectstaletoken", 12.0),
        color: MOOD_COLORS.err,
        strength: 1.0,
      },
      {
        x: BY_ID.explorer3d!.x + STAGE_W * 0.5,
        y: BY_ID.explorer3d!.y + STAGE_H * 0.55,
        triggerSec: t3dCollision,
        color: MOOD_COLORS.err,
        strength: 1.15,
      },
    ],
    [tInvWord, t3dCollision],
  );

  const outroFade = spring({
    frame: Math.max(0, (timeSec - tOutro) * fps),
    fps,
    config: VAPOR_SPRINGS.calm,
  });

  return (
    <AbsoluteFill
      style={{
        background: "#121212",
        color: VAPOR_COLORS.inkLight,
        fontFamily: VAPOR_FONT_FAMILY,
        fontFeatureSettings: '"calt" 1, "liga" 1',
        WebkitFontSmoothing: "antialiased",
        overflow: "hidden",
      }}
    >
      <Audio src={staticFile("audio/tla101-narration.wav")} volume={1.0} />
      <Sequence from={Math.round(t3dCollision * fps)} durationInFrames={22}>
        <Audio src={staticFile("audio/verify.wav")} volume={0.26} />
      </Sequence>
      <Sequence from={Math.round(tOutro * fps)} durationInFrames={65}>
        <Audio src={staticFile("audio/outro.wav")} volume={0.32} />
      </Sequence>

      <LivingDotField
        width={STAGE_W}
        height={STAGE_H}
        camX={camX}
        camY={camY}
        zoom={zoom}
        timeSec={timeSec}
        moodColor={moodColor}
        focalWorld={focalWorld}
        pulses={dotPulses}
      />

      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: STAGE_W,
          height: STAGE_H,
          transformOrigin: "center center",
          transform: `scale(${zoom}) translate3d(${-camX}px, ${-camY}px, 0)`,
        }}
      >
        <div style={{ position: "absolute", left: BY_ID.hook!.x, top: BY_ID.hook!.y, width: STAGE_W, height: STAGE_H }}>
          <HookStation timeSec={timeSec} fps={fps} />
        </div>

        <div style={{ position: "absolute", left: BY_ID.history!.x, top: BY_ID.history!.y, width: STAGE_W, height: STAGE_H, paddingTop: 95, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <EditorialTimeline milestones={historyMilestones} timeSec={timeSec} fps={fps} />
        </div>

        <div style={{ position: "absolute", left: BY_ID.behaviors!.x, top: BY_ID.behaviors!.y, width: STAGE_W, height: STAGE_H, paddingTop: 95, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <TlaBehaviorTrace
            timeSec={timeSec}
            fps={fps}
            tBehavior={getWordTime(NARRATION, "behaviors", "behavior", 2.5)}
            tSnapshot={getWordTime(NARRATION, "behaviors", "snapshot", 8.5)}
            tPrime={getWordTime(NARRATION, "behaviors", "prime", 14.5)}
          />
        </div>

        <div style={{ position: "absolute", left: BY_ID.vapor_spec!.x, top: BY_ID.vapor_spec!.y, width: STAGE_W, height: STAGE_H, paddingTop: 95, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <CodeBlock
            title="vapor / specs / PoolLease.tla"
            language="tla"
            lines={VAPOR_POOL_LEASE_LINES}
            focusRange={codeFocus}
            focusColor={codeFocusColor}
          />
        </div>

        <div style={{ position: "absolute", left: BY_ID.state_machine!.x, top: BY_ID.state_machine!.y, width: STAGE_W, height: STAGE_H, paddingTop: 105, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <TlaStateMachineDiagram
            timeSec={timeSec}
            fps={fps}
            tStart={tStateMachine + 0.2}
            tAcquire={getWordTime(NARRATION, "state_machine", "acquires", 4.0)}
            tStale={getWordTime(NARRATION, "state_machine", "rejectstaletoken", 12.0)}
          />
        </div>

        <div style={{ position: "absolute", left: BY_ID.explorer3d!.x, top: BY_ID.explorer3d!.y, width: STAGE_W, height: STAGE_H, paddingTop: 100, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {show3D && (
            <StateSpace3D
              width={STAGE_W}
              height={STAGE_H - 100}
              localSec={Math.max(0, timeSec - tExplorer3d)}
              exploreStartSec={Math.max(0.4, t3dExplore - tExplorer3d)}
              collisionSec={Math.max(3.5, t3dCollision - tExplorer3d)}
              traceSec={Math.max(6.8, t3dTrace - tExplorer3d)}
              fps={fps}
              labels={{
                root: "leases = {}",
                step1: "Acquire(s1, tok=1)",
                step2: "stale host retry",
                bug: "DOUBLE LEASE  ✗",
                okStatus: "checking NoDoubleLease",
                errStatus: "NoDoubleLease violated · trace found",
              }}
            />
          )}
        </div>

        <div style={{ position: "absolute", left: BY_ID.practice!.x, top: BY_ID.practice!.y, width: STAGE_W, height: STAGE_H, paddingTop: 95, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <TlaPracticeStack
            timeSec={timeSec}
            fps={fps}
            tTop={tPractice + 0.3}
            tUnit={getWordTime(NARRATION, "practice", "unit", 5.0)}
            tSim={getWordTime(NARRATION, "practice", "simulation", 10.5)}
            tTrace={getWordTime(NARRATION, "practice", "validator", 16.5)}
          />
        </div>

        <div style={{ position: "absolute", left: BY_ID.advanced!.x, top: BY_ID.advanced!.y, width: STAGE_W, height: STAGE_H, paddingTop: 95, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <TlaAdvancedGrid
            timeSec={timeSec}
            fps={fps}
            tLiveness={getWordTime(NARRATION, "advanced", "liveness", 4.0)}
            tRefinement={getWordTime(NARRATION, "advanced", "refinement", 10.5)}
          />
        </div>

        <div style={{ position: "absolute", left: BY_ID.outro!.x, top: BY_ID.outro!.y, width: STAGE_W, height: STAGE_H, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24, opacity: outroFade }}>
          <VaporMark size={126} color={VAPOR_COLORS.inkLight} maskIdPrefix="tla101-end" />
          <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: "0.08em", color: VAPOR_COLORS.inkLightMuted }}>
            vapor.town
          </div>
        </div>
      </div>

      <TemporalCaptions phrases={NARRATION.phrases} />
    </AbsoluteFill>
  );
};
