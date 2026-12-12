# AGENTS.md — vaportown/vapor-content

Read [skills/vapor-video-explainer/SKILL.md](skills/vapor-video-explainer/SKILL.md) before authoring or editing any episode or engine primitive.

## Verification Checklist Before Committing

1. `npm run typecheck` (`tsc --noEmit`) — zero errors.
2. Visual QA via `--stills-only` — inspect every station PNG before exporting full MP4s.
3. Never commit `out/`, `public/audio/`, `public/media/`, `.env`, or API keys.
4. Keep `OpenMono Nerd` WOFF2 font attribution (`public/fonts/OFL.txt`) and Wikimedia Commons attribution (`media.generated.json`) intact.

## Review the PoolLease explanation

Use [Cumulus](https://github.com/vaportown/cumulus) with [Vapor](https://github.com/vaportown/vapor) checked out beside this repository. From the episode repository root, compare the working model with a local revision in Vapor.

```sh
cumulus affected --repo vapor=../vapor --in vapor --since origin/main --json
cumulus check --repo vapor=../vapor
```

For each finding, read the named definition in the model and compare both the display and speech cues in the `vapor_spec` scene of `tla101`. [The registry](cumulus.json) matches literal text. Review the surrounding logic for changes that preserve those strings. When a cue changes, keep its two quote selectors unique and rerun the check.
