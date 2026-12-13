import React from "react";
import { NERD_GLYPHS, type NerdGlyphName } from "./glyphs";
import {
  VAPOR_COLORS,
  VAPOR_FONT_FAMILY,
  type SurfacePalette,
} from "./tokens";
import { markPaths } from "./mark";

export const VaporMark: React.FC<{
  size?: number;
  color?: string;
  maskIdPrefix?: string;
  style?: React.CSSProperties;
}> = ({
  size = 48,
  color = "currentColor",
  maskIdPrefix = "vm",
  style,
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 100 100"
    width={size}
    height={size}
    fill="none"
    style={{ display: "block", flexShrink: 0, ...style }}
  >
    <defs>
      <mask id={`${maskIdPrefix}-m1`} maskUnits="userSpaceOnUse">
        <rect x="-10" y="-10" width="120" height="120" fill="white" />
        <path
          d={markPaths.middle}
          fill="black"
          stroke="black"
          strokeWidth={markPaths.knockout}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </mask>
    </defs>
    <path d={markPaths.middle} fill={color} />
    <path d={markPaths.left} fill={color} mask={`url(#${maskIdPrefix}-m1)`} />
    <path d={markPaths.right} fill={color} mask={`url(#${maskIdPrefix}-m1)`} />
  </svg>
);

export const VaporPlume: React.FC<{
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ size = 20, color = "currentColor", style }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="24 4 52 92"
    width={Math.round(size * 0.62)}
    height={size}
    fill="none"
    style={{ display: "inline-block", flexShrink: 0, ...style }}
  >
    <path d={markPaths.middle} fill={color} />
  </svg>
);

export const VaporWatermark: React.FC<{
  size?: number;
  color?: string;
  opacity?: number;
  style?: React.CSSProperties;
}> = ({ size = 560, color = VAPOR_COLORS.inkLight, opacity = 0.045, style }) => (
  <div
    style={{
      position: "absolute",
      pointerEvents: "none",
      opacity,
      ...style,
    }}
  >
    <VaporMark size={size} color={color} maskIdPrefix="vwm" />
  </div>
);

export const NerdIcon: React.FC<{
  name: NerdGlyphName;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ name, size = 24, color, style }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: "1.18em",
      height: "1em",
      fontFamily: VAPOR_FONT_FAMILY,
      fontStyle: "normal",
      fontWeight: 400,
      fontSize: size,
      lineHeight: 1,
      color,
      flexShrink: 0,
      ...style,
    }}
  >
    {NERD_GLYPHS[name]}
  </span>
);

export const IconRing: React.FC<{
  name: NerdGlyphName;
  size?: number;
  ringSize?: number;
  color: string;
  borderColor?: string;
  bg?: string;
}> = ({ name, size = 22, ringSize = 46, color, borderColor, bg }) => (
  <span
    style={{
      width: ringSize,
      height: ringSize,
      borderRadius: "50%",
      border: `1.5px solid ${borderColor ?? color}`,
      background: bg ?? "transparent",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      color,
      flexShrink: 0,
    }}
  >
    <NerdIcon name={name} size={size} color={color} />
  </span>
);

export const HatchDivider: React.FC<{
  palette: SurfacePalette;
  label: string;
  leftGlyphs?: readonly [NerdGlyphName, NerdGlyphName];
  rightGlyph?: NerdGlyphName;
  accentColor?: string;
  progress?: number;
}> = ({
  palette,
  label,
  leftGlyphs = ["terminal", "rust"],
  rightGlyph = "verified",
  accentColor,
  progress = 1,
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 18,
      width: "100%",
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <IconRing
        name={leftGlyphs[0]}
        color={palette.fg}
        borderColor={palette.ruleStrong}
      />
      <IconRing
        name={leftGlyphs[1]}
        color={accentColor ?? VAPOR_COLORS.accent}
        borderColor={accentColor ?? VAPOR_COLORS.accent}
      />
    </div>
    <div
      style={{
        flex: 1,
        height: 30,
        borderRadius: 6,
        border: `1px solid ${palette.rule}`,
        overflow: "hidden",
        position: "relative",
      }}
    >
      <div
        style={{
          width: `${Math.max(0, Math.min(1, progress)) * 100}%`,
          height: "100%",
          backgroundImage: `repeating-linear-gradient(-45deg, transparent 0 8px, ${palette.rule} 8px 10px)`,
        }}
      />
    </div>
    <span
      style={{
        padding: "5px 12px",
        border: `1px solid ${palette.ruleStrong}`,
        borderRadius: 5,
        fontSize: 15,
        fontWeight: 700,
        letterSpacing: "0.09em",
        textTransform: "uppercase",
        color: palette.muted,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </span>
    <IconRing
      name={rightGlyph}
      color={VAPOR_COLORS.ok}
      borderColor={VAPOR_COLORS.ok}
    />
  </div>
);

export const IndexBadge: React.FC<{
  index: string;
  label: string;
  palette: SurfacePalette;
  accent?: string;
}> = ({ index, label, palette, accent }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 12,
      fontSize: 16,
      fontWeight: 700,
      letterSpacing: "0.1em",
      textTransform: "uppercase",
      color: accent ?? palette.muted,
    }}
  >
    <span
      style={{
        padding: "4px 10px",
        borderRadius: 5,
        border: `1.5px solid ${accent ?? palette.ruleStrong}`,
        color: accent ?? palette.fg,
      }}
    >
      {index}
    </span>
    <span>{label}</span>
  </div>
);

export const HairlineGuides: React.FC<{
  columns?: number;
  color: string;
  insetX?: number;
}> = ({ columns = 12, color, insetX = 0 }) => (
  <div
    style={{
      position: "absolute",
      top: 0,
      bottom: 0,
      left: insetX,
      right: insetX,
      display: "grid",
      gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
      pointerEvents: "none",
    }}
  >
    {Array.from({ length: columns }).map((_, idx) => (
      <span
        key={idx}
        style={{
          borderLeft: `1px solid ${color}`,
          borderRight: idx === columns - 1 ? `1px solid ${color}` : undefined,
        }}
      />
    ))}
  </div>
);
