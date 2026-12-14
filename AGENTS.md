<!-- hraness-vapor:start -->
## Working on Vapor

Before changing Vapor, read the original project requests, full conversations, notes, and reviews you have permission to use. Keep private material local. Treat history as evidence. Give the most recent direction the most weight. State what the person wants to accomplish in their words and name any gaps in the evidence.

Question the model behind the problem. Compare different approaches with the same example, including what you can remove or reuse. Check primary sources where the choice depends on them. Coordinate with active work. Keep each fact in one place.

Prove the smallest useful change from start to finish before extending it. Try an interruption and a bad input. For a screen, use it from a fresh start at narrow and wide sizes. Check what people can see and do while data changes. Measure before and after. Lead with the result, show the evidence, and say what remains untested.
<!-- hraness-vapor:end -->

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
Use [Cumulus](https://github.com/vaportown/cumulus) 0.16 or later to trace a [Vapor](https://github.com/vaportown/vapor) release to the episode and social cards. Before generating narration, list the claims that cite Vapor or depend on another claim that does.

<!-- watch[caption.review] -->
```sh
cumulus references --in vapor --registry-only
```

<!-- watch[caption.review] -->
The plan reads only `cumulus.json`. A result of `passages=unscanned` means the locations are unknown. After generating the captions, run the full lookup to find each quote, scene, and JSON pointer.

<!-- watch[caption.review] -->
```sh
cumulus references --in vapor
```

<!-- watch[caption.review] -->
Neither lookup verifies a claim. Check out the new Vapor revision at `../vapor`. From the episode root, compare it with the previous revision. Replace `origin/main` with the earlier tag or commit when comparing releases.

```sh
cumulus affected --repo vapor=../vapor --in vapor --since origin/main --changes-only --selectors
cumulus chunks tla101.pool.init --repo vapor=../vapor --jsonl
node scripts/render-og.mjs --list --only=vapor-default,vapor-cli,vapor-vlint
```

<!-- watch[caption.review] -->
Try reversing the caption for `AcquireLease` in memory. The script uses `next_token` on screen and `next token` in speech.

<!-- watch[caption.review] -->
```sh
cumulus probe src/episodes/tla101/script.json --repo vapor=../vapor \
  --before 'increments next_token' --after 'decrements next_token' --json
```

<!-- watch[caption.review] -->
Expect exit 0 and `tla101.pool.acquire` in `document`. The edit changes `display` and leaves `speak` and the station ID intact.

<!-- watch[caption.review] -->
Cumulus reads `each` on a word list. Try changing the eighth word of the generated caption while leaving the full sentence alone.

<!-- watch[caption.review] -->
```sh
cumulus probe src/episodes/tla101/narration.generated.json --repo vapor=../vapor \
  --pointer /phrases/13/words/7/text --value '"decrements"' --json
```

<!-- watch[caption.review] -->
Expect `tla101.pool.acquire` in `source` and an empty `document` list. Change the path to `/phrases/13/words/7/startSec` and the value to `85.72`. Only timing changes, so the command exits 1. Both probes leave the file untouched.

<!-- watch[caption.review] -->
Test the code highlight separately. Move `AcquireLease` to the lines for `Init` in memory. Expect only `tla101.pool.acquire` in `broken`. The caption and speech stay the same.

<!-- watch[caption.review] -->
```sh
cumulus probe src/episodes/tla101/poolLeaseFocus.ts --repo vapor=../vapor \
  --before 'range: [7, 11]' --after 'range: [4, 5]' --json
```

<!-- watch[caption.review] -->
Test the renderer with an intact transcript. Give the caption ribbon an empty list in memory.

<!-- watch[caption.review] -->
```sh
cumulus probe src/episodes/tla101/Tla101Spatial.tsx --repo vapor=../vapor \
  --before 'phrases={NARRATION.phrases}' --after 'phrases={[]}' --json
```

<!-- watch[caption.review] -->
Expect `tla101.captions` in `broken`. The five cues beside the code panel and the `RejectStaleToken` cue depend on that caption input. Compare the ribbon with the script at each cue before approving a renderer change.

<!-- watch[caption.review] -->
After adding or moving a cue, compare this checkout with the pull request base. Use the base commit in place of `origin/main` if they differ. CI runs this comparison only on pull requests.

<!-- watch[caption.review] -->
```sh
cumulus coverage --since origin/main --fail-on-loss --fail-on-exclusion --candidates --json
```

<!-- watch[caption.review] -->
Read each gap’s old and new pointers. If `ambiguous` is true, compare the reported locations with the diff to identify which copy lost coverage. In the `Spec` cue, `display` and `speak` have identical text. Moving the caption can leave speech covered and the caption untracked. Move the selector with the caption and rerun the comparison.

<!-- watch[caption.review] -->
Stage moved files before comparing. The check fails if a document leaves the registry but stays tracked at the same path or moves unambiguously with identical contents. Check `unregistered` for edited moves and deletions too.

<!-- watch[caption.review] -->
Read `candidates` for unmarked text added or removed on either side of the edit. A match alone leaves the exit code unchanged. For example, inspect both `RejectStaleToken` in a caption and `Reject Stale Token` in speech. Add selectors for any new claim the script repeats.

When a [registered claim](cumulus.json) changes, review its sources before recording support.

1. Read the named definition in `specs/PoolLease.tla` or the abbreviation in `LICENSE`. A complete line ignores indentation. A range includes indentation and every line between its boundaries. A comment can preserve a match.
2. For `tla101`, compare the `display` and `speak` fields with the generated phrase, word list, and shortened code example. A quote must occur once within its JSON pointer. If a scene moves, check the code panel’s coordinates and update the station and each phrase’s `stationId`, `text`, and `words` pointers together.
3. After changing a script, regenerate the narration and listen to the affected cues. The checks cover speech inputs and caption text. Audio and rendered images need separate review.
4. Use `cumulus record` with the claim ID, assessment, `--repo vapor=../vapor`, and `--evidence` naming the source revision and result. Inspect the output in a separate file before replacing `cumulus.reviews.json`. Episode reviews expire after 180 days.
5. Run the same checks as CI with Node 24 or later.

```sh
cumulus check --repo vapor=../vapor --require-reviews --summary
cumulus test --repo vapor=../vapor
node --test scripts/review-content.mjs
node --test scripts/*.test.mjs
```

Pair each risky edit with a nearby control in [cumulus.tests.json](cumulus.tests.json). Source cases test station IDs and ordered words. Use `"kind":"document"` to test captions, speech, generated phrases, and on-screen code separately. Keep the quote intact and change a qualifier beside it. A station ID change should affect the source case and leave the passage alone.

Predict every affected claim, including dependents. For a changed station ID, `expectBroken` names the claim whose identity check fails. A dependent can need review while its own selection passes. If a case stops matching, inspect the change before replacing its example. The Node tests also compare passage keys and generated words.

CI requires a current review for every claim. It reads the model and license from Vapor’s `main` on each pull request and push to `main`. To recheck after an upstream change, run **Review video claims** from Actions.
