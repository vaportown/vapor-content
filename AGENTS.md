# Vapor video production

Read [skills/vapor-video-explainer/SKILL.md](skills/vapor-video-explainer/SKILL.md) before authoring or editing any episode or engine primitive.

## Before committing

1. Run `npm run typecheck` and resolve all errors.
2. Render with `--stills-only` and inspect every station PNG before exporting full MP4s.
3. Never commit `out/`, `public/audio/`, `public/media/`, `.env`, or API keys.
4. Keep `OpenMono Nerd` WOFF2 font attribution (`public/fonts/OFL.txt`) and Wikimedia Commons attribution (`media.generated.json`) intact.
5. For scored films, follow the [production guide](skills/vapor-video-explainer/SKILL.md). Run `npm run check-film -- --episode=<id>` before rendering and add `--video` after export. Inspect flagged frames in context and listen to every changed line. Preserve the Newsreader license and the voice, score, and asset credits.
6. For graphics, follow the [drawing guide](skills/vapor-video-explainer/GRAPHICS.md). Search with `npm run graphics -- <subject>` before drawing another version. Inspect the still gallery before adding `--motion`. Check transparent exports over light and dark grounds. The external index contains links. Review the license and notices for any material you use.

Use these offline tests for changes to the voice or depth pipelines. They use synthetic fixtures and need no model download. The voice speed test uses FFmpeg.

```sh
uv run --python 3.12 --with numpy --with scipy --with soundfile python -B scripts/test_narrate.py
uv run --python 3.12 --with numpy --with pillow python -B scripts/build-depth-assets.test.py
```

## Review the PoolLease explanation and social cards

<!-- claim[caption.review] -->
Use [Cumulus](https://github.com/vaportown/cumulus) 0.7 or later and check out [Vapor](https://github.com/vaportown/vapor) beside this repository. From the episode repository root, compare the working model with a local revision.

```sh
cumulus affected --repo vapor=../vapor --in vapor --since origin/main --selectors
cumulus chunks tla101.pool.init --repo vapor=../vapor --jsonl
node scripts/render-og.mjs --list --only=vapor-default,vapor-cli,vapor-vlint
```

When a [registered claim](cumulus.json) changes, review its sources before recording support.

1. Read the named definition in `specs/PoolLease.tla` or the abbreviation in `LICENSE`. A complete line ignores indentation. A range includes indentation and every line between its boundaries. A comment can preserve a match.
2. For `tla101`, compare the `display` and `speak` fields with the generated phrase, word list, and shortened code example. A quote must occur once within its JSON pointer. If a scene moves, update the station and each phrase’s `stationId` and `text` pointers together.
3. After changing a script, regenerate the narration and listen to the affected cues. The checks cover speech inputs and caption text. Audio and rendered images need separate review.
4. Use `cumulus record` with the claim ID, assessment, `--repo vapor=../vapor`, and `--evidence` naming the source revision and result. Inspect the output in a separate file before replacing `cumulus.reviews.json`. Episode reviews expire after 180 days.
5. Run the same checks as CI with Node 24 or later.

```sh
cumulus check --repo vapor=../vapor --require-reviews --summary
cumulus test --repo vapor=../vapor
node --test scripts/review-content.mjs scripts/*.test.mjs
```

Pair each risky edit with a nearby control in [cumulus.tests.json](cumulus.tests.json). Source cases test station IDs. Use `"kind":"document"` to test captions, speech, generated phrases, and on-screen code separately. Keep the quote intact and change a qualifier beside it. A station ID change should affect the source case and leave the passage alone.

Predict every affected claim, including dependents. For a changed station ID, `expectBroken` names the claim whose identity check fails. A dependent can need review while its own selection passes. If a case stops matching, inspect the change before replacing its example. The Node tests also compare passage keys and generated words.

CI requires a current review for every claim. It reads the model and license from Vapor’s `main` on each pull request and push to `main`. To recheck after an upstream change, run **Review video claims** from Actions.
