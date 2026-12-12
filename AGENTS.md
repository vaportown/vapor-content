# Vapor video production

Read [skills/vapor-video-explainer/SKILL.md](skills/vapor-video-explainer/SKILL.md) before authoring or editing any episode or engine primitive.

## Before committing

1. Run `npm run typecheck` and resolve all errors.
2. Render with `--stills-only` and inspect every station PNG before exporting full MP4s.
3. Never commit `out/`, `public/audio/`, `public/media/`, `.env`, or API keys.
4. Keep `OpenMono Nerd` WOFF2 font attribution (`public/fonts/OFL.txt`) and Wikimedia Commons attribution (`media.generated.json`) intact.

## Review the PoolLease explanation and social cards

Use the [Cumulus CLI](https://github.com/vaportown/cumulus) and check out [Vapor](https://github.com/vaportown/vapor) beside this repository. From the episode repository root, inspect the inputs and compare the working model with a local revision.

```sh
cumulus affected --repo vapor=../vapor --in vapor --since origin/main --summary
cumulus chunks tla101.pool.init --repo vapor=../vapor --jsonl
node scripts/render-og.mjs --list --only=vapor-default,vapor-cli,vapor-vlint
```

When a [registered claim](cumulus.json) changes, review its sources before recording support.

1. Read the named definition in `specs/PoolLease.tla` or the abbreviation in `LICENSE`. Cumulus ignores indentation when matching a complete model line. Block comments and unreachable code can preserve a match after the surrounding logic changes.
2. For `tla101`, compare the `display` and `speak` fields with the generated phrase, word list, and shortened code example. A quote must occur once within its JSON pointer. Update the station and phrase pointers together if scenes move.
3. After changing a script, regenerate the narration and listen to the affected cues. The checks cover speech inputs and caption text. Audio and rendered images need separate review.
4. Use `cumulus record` with the claim ID, assessment, `--repo vapor=../vapor`, and `--evidence` naming the source revision and result. Inspect the output in a separate file before replacing `cumulus.reviews.json`. Episode reviews expire after 180 days.
5. Run the same checks as CI with Node 24 or later.

```sh
cumulus check --repo vapor=../vapor --summary
node --test scripts/review-content.mjs
```

CI reads the model and license from Vapor’s `main` on each pull request and push to `main`. To recheck after an upstream change, run **Review video claims** from Actions.
