# AGENTS.md — vaportown/vapor-content

Read [skills/vapor-video-explainer/SKILL.md](skills/vapor-video-explainer/SKILL.md) before authoring or editing any episode or engine primitive.

## Verification Checklist Before Committing

1. `npm run typecheck` (`tsc --noEmit`) — zero errors.
2. Visual QA via `--stills-only` — inspect every station PNG before exporting full MP4s.
3. Never commit `out/`, `public/audio/`, `public/media/`, `.env`, or API keys.
4. Keep `OpenMono Nerd` WOFF2 font attribution (`public/fonts/OFL.txt`) and Wikimedia Commons attribution (`media.generated.json`) intact.
