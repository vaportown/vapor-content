import React from "react";
import { VAPOR_COLORS, VAPOR_FONT_FAMILY } from "./tokens";

export type CodeLanguage = "tla" | "glsl" | "ts" | "rust";

type TokenKind =
  | "keyword"
  | "type"
  | "operator"
  | "primed"
  | "string"
  | "number"
  | "comment"
  | "identifier"
  | "def"
  | "plain";

interface Token {
  readonly kind: TokenKind;
  readonly text: string;
}

const KEYWORDS_BY_LANG: Record<CodeLanguage, Set<string>> = {
  tla: new Set([
    "MODULE", "EXTENDS", "CONSTANTS", "CONSTANT", "VARIABLES", "VARIABLE",
    "LET", "IN", "IF", "THEN", "ELSE", "EXCEPT", "UNCHANGED", "TRUE", "FALSE",
  ]),
  glsl: new Set([
    "uniform", "varying", "in", "out", "const", "return", "if", "else",
    "for", "while", "struct", "precision", "highp", "mediump",
  ]),
  ts: new Set([
    "export", "import", "from", "const", "let", "function", "return", "if",
    "else", "for", "interface", "type", "readonly", "new", "true", "false",
  ]),
  rust: new Set([
    "pub", "fn", "let", "mut", "struct", "enum", "impl", "match", "if",
    "else", "return", "for", "in", "use", "const", "true", "false",
  ]),
};

const TYPES_BY_LANG: Record<CodeLanguage, Set<string>> = {
  tla: new Set(["Integers", "FiniteSets", "Cardinality"]),
  glsl: new Set([
    "void", "float", "int", "bool", "vec2", "vec3", "vec4", "mat2", "mat3",
    "mat4", "sampler2D", "normalize", "smoothstep", "mix", "clamp", "dot",
    "pow", "sin", "cos", "exp", "sqrt", "length", "reflect", "fwidth", "max", "min",
  ]),
  ts: new Set(["number", "string", "boolean", "void", "Float32Array"]),
  rust: new Set(["u64", "u32", "usize", "f32", "f64", "bool", "Option", "Result"]),
};

const TOKEN_COLORS: Record<TokenKind, string> = {
  keyword: VAPOR_COLORS.accent,
  def: VAPOR_COLORS.ok,
  type: "#7ae3ac",
  operator: VAPOR_COLORS.warn,
  primed: "#f0a07a",
  string: "#7ae3ac",
  number: "#d39aa4",
  comment: "rgba(242, 242, 240, 0.42)",
  identifier: VAPOR_COLORS.inkLight,
  plain: "rgba(242, 242, 240, 0.72)",
};

function tokenizeLine(line: string, lang: CodeLanguage): Token[] {
  const tokens: Token[] = [];
  const keywords = KEYWORDS_BY_LANG[lang];
  const types = TYPES_BY_LANG[lang];
  let i = 0;

  if (lang === "tla") {
    const defMatch = /^([A-Z][A-Za-z0-9_]*)(?=\s*(\([^)]*\))?\s*==)/.exec(line);
    if (defMatch) {
      tokens.push({ kind: "def", text: defMatch[1]! });
      i = defMatch[1]!.length;
    }
  }

  while (i < line.length) {
    const rest = line.slice(i);

    // Comments
    if ((lang === "tla" && rest.startsWith("\\*")) || (lang !== "tla" && rest.startsWith("//"))) {
      tokens.push({ kind: "comment", text: rest });
      break;
    }

    if (lang === "tla") {
      const divMatch = /^(-{4,}|={4,})/.exec(rest);
      if (divMatch) {
        tokens.push({ kind: "comment", text: divMatch[0] });
        i += divMatch[0].length;
        continue;
      }
    }

    // String literal
    const strMatch = /^"[^"]*"/.exec(rest);
    if (strMatch) {
      tokens.push({ kind: "string", text: strMatch[0] });
      i += strMatch[0].length;
      continue;
    }

    // Operators
    const opRegex =
      lang === "tla"
        ? /^(\[\]|<>|~>|==|=>|<=|>=|\|->|\/\\|\\\/|\\A\b|\\E\b|\\in\b|\\cup\b|\\subseteq\b|<<|>>|\.\.|#|\~)/
        : /^(==|!=|<=|>=|=>|->|\+=|-=|\*=|\/=|&&|\|\|)/;
    const opMatch = opRegex.exec(rest);
    if (opMatch) {
      tokens.push({ kind: "operator", text: opMatch[0] });
      i += opMatch[0].length;
      continue;
    }

    // TLA+ primed variable
    if (lang === "tla") {
      const primeMatch = /^([A-Za-z_][A-Za-z0-9_]*')/.exec(rest);
      if (primeMatch) {
        tokens.push({ kind: "primed", text: primeMatch[0] });
        i += primeMatch[0].length;
        continue;
      }
    }

    // Identifiers, keywords, types, functions
    const idMatch = /^([A-Za-z_][A-Za-z0-9_]*)/.exec(rest);
    if (idMatch) {
      const word = idMatch[0];
      const nextChar = line[i + word.length];
      let kind: TokenKind = "identifier";
      if (keywords.has(word)) kind = "keyword";
      else if (types.has(word)) kind = "type";
      else if (lang !== "tla" && nextChar === "(") kind = "def";
      tokens.push({ kind, text: word });
      i += word.length;
      continue;
    }

    // Numbers (int & float)
    const numMatch = /^\d+(\.\d+)?/.exec(rest);
    if (numMatch) {
      tokens.push({ kind: "number", text: numMatch[0] });
      i += numMatch[0].length;
      continue;
    }

    tokens.push({ kind: "plain", text: line[i]! });
    i += 1;
  }

  return tokens;
}

const LANG_BADGE: Record<CodeLanguage, string> = {
  tla: "TLA+",
  glsl: "GLSL",
  ts: "TypeScript",
  rust: "Rust",
};

export const CodeBlock: React.FC<{
  title?: string;
  language: CodeLanguage;
  lines: readonly string[];
  focusRange?: readonly [number, number] | null;
  focusColor?: string;
  fontSize?: number;
  width?: number;
}> = ({
  title,
  language,
  lines,
  focusRange = null,
  focusColor = VAPOR_COLORS.accent,
  fontSize = 22,
  width = 1420,
}) => {
  return (
    <div
      style={{
        width,
        borderRadius: 16,
        background: "#151515",
        border: "1.5px solid rgba(242, 242, 240, 0.14)",
        boxShadow: "0 24px 70px rgba(0, 0, 0, 0.52)",
        overflow: "hidden",
        fontFamily: VAPOR_FONT_FAMILY,
        fontFeatureSettings: '"calt" 1, "liga" 1',
      }}
    >
      {title && (
        <div
          style={{
            padding: "13px 26px",
            borderBottom: "1px solid rgba(242, 242, 240, 0.10)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 16,
            color: "rgba(242, 242, 240, 0.56)",
            letterSpacing: "0.06em",
          }}
        >
          <span>{title}</span>
          <span style={{ color: VAPOR_COLORS.accent, fontWeight: 700 }}>
            {LANG_BADGE[language]}
          </span>
        </div>
      )}

      <div style={{ padding: "22px 0", display: "flex", flexDirection: "column" }}>
        {lines.map((line, idx) => {
          const lineNo = idx + 1;
          const inFocus =
            !focusRange || (lineNo >= focusRange[0] && lineNo <= focusRange[1]);
          const tokens = tokenizeLine(line, language);

          return (
            <div
              key={lineNo}
              style={{
                display: "flex",
                alignItems: "baseline",
                padding: "3px 28px 3px 20px",
                background:
                  focusRange && inFocus
                    ? "rgba(242, 242, 240, 0.045)"
                    : "transparent",
                borderLeft:
                  focusRange && inFocus
                    ? `3.5px solid ${focusColor}`
                    : "3.5px solid transparent",
                opacity: inFocus ? 1 : 0.28,
                fontSize,
                lineHeight: 1.52,
                whiteSpace: "pre",
              }}
            >
              <span
                style={{
                  width: 44,
                  flexShrink: 0,
                  textAlign: "right",
                  marginRight: 24,
                  fontSize: fontSize * 0.72,
                  color: "rgba(242, 242, 240, 0.26)",
                  userSelect: "none",
                }}
              >
                {lineNo}
              </span>
              <span>
                {line.length === 0 ? " " : null}
                {tokens.map((tok, tIdx) => (
                  <span
                    key={tIdx}
                    style={{
                      color: TOKEN_COLORS[tok.kind],
                      fontWeight:
                        tok.kind === "keyword" ||
                        tok.kind === "def" ||
                        tok.kind === "primed"
                          ? 700
                          : 400,
                      fontStyle: tok.kind === "comment" ? "italic" : "normal",
                    }}
                  >
                    {tok.text}
                  </span>
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
