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

## Review the PoolLease explanation and social cards

<!-- claim[caption.review] -->
Use [Cumulus](https://github.com/vaportown/cumulus) 0.9 or later to trace a [Vapor](https://github.com/vaportown/vapor) release to the episode and social cards. Before generating narration, list the claims that cite Vapor or depend on another claim that does.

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

When a [registered claim](cumulus.json) changes, review its sources before recording support.

1. Read the named definition in `specs/PoolLease.tla` or the abbreviation in `LICENSE`. A complete line ignores indentation. A range includes indentation and every line between its boundaries. A comment can preserve a match.
2. For `tla101`, compare the `display` and `speak` fields with the generated phrase, word list, and shortened code example. A quote must occur once within its JSON pointer. If a scene moves, check the code panel’s coordinates and update the station and each phrase’s `stationId` and `text` pointers together.
3. After changing a script, regenerate the narration and listen to the affected cues. The checks cover speech inputs and caption text. Audio and rendered images need separate review.
4. Use `cumulus record` with the claim ID, assessment, `--repo vapor=../vapor`, and `--evidence` naming the source revision and result. Inspect the output in a separate file before replacing `cumulus.reviews.json`. Episode reviews expire after 180 days.
5. Run the same checks as CI with Node 24 or later.

```sh
cumulus check --repo vapor=../vapor --require-reviews --summary
cumulus test --repo vapor=../vapor
node --test scripts/review-content.mjs
```

Pair each risky edit with a nearby control in [cumulus.tests.json](cumulus.tests.json). Source cases test station IDs. Use `"kind":"document"` to test captions, speech, generated phrases, and on-screen code separately. Keep the quote intact and change a qualifier beside it. A station ID change should affect the source case and leave the passage alone.

Predict every affected claim, including dependents. For a changed station ID, `expectBroken` names the claim whose identity check fails. A dependent can need review while its own selection passes. If a case stops matching, inspect the change before replacing its example. The Node tests also compare passage keys and generated words.

CI requires a current review for every claim. It reads the model and license from Vapor’s `main` on each pull request and push to `main`. To recheck after an upstream change, run **Review video claims** from Actions.
