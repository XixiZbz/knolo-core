# Paint Check

**Can a receipt for the default row answer a question about the selected row?** Try swapping the two genuine receipts in the [test](tests/evidence.test.mjs). Knolo still verifies the default query. The host refuses to use it for the selected state, where the same text falls below the contrast target.

![Offline departure board showing the selected row at 4.15 to 1 against a 4.5 target](reports/preview.png)

## Try it locally

Use Node 24 and npm in this directory. Only dependency installation needs registry access.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run check
npm run replay
npm run demo
```

Open the generated `preview.html`. Switch rows, then choose **First pass** to find the lowest alpha byte that clears the target on that surface. The slider simulates edits. Only the original inputs have receipts.

| 16px regular label | Source      | Background | Painted ink | Ratio, abbreviated | Target 4.5 |
| ------------------ | ----------- | ---------- | ----------- | -----------------: | ---------- |
| Default row        | `#1b2d48aa` | `#ffffff`  | `#677385`   |           4.808025 | Meets      |
| Selected row       | `#1b2d48aa` | `#d2dee4`  | `#58687c`   |           4.153188 | Below      |
| Platform advisory  | `#317abfff` | `#ffffff`  | `#317abf`   |           4.499944 | Below      |

The third case displays as **4.50**. [The calculation](src/contrast.mjs) compares before formatting. The example models straight alpha over a flat sRGB surface with 8-bit channels. It covers one numeric check. See the [rule and W3C references](notes/rule.md) for scope and assumptions.

## Inspect the proof

[Image](pack/files.v5) · [Policy](pack/policy.json) · [Pin](pack/pin.json) · [All five CLI verify and cite results](reports/verification.json)

```text
sha256     d52dbeed81adc0a21b5c5d7b7b5ebf7b8ac7a7d9110eee067610c9106cdb480c
stateRoot  sha256-931a56ca5f87d3d4ddec988d94165d96091c835552aacd560e633341fcccdb1c
```

For a single query, run these commands after installation.

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify pack/selected.receipt.json --pack pack/files.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite pack/selected.receipt.json --pack pack/files.v5
```

- **Check** runs both CLI commands for each bundle and compares the output, file hashes and answers against the saved report. The [host](src/evidence.mjs) reads parameters from the returned objects. For the selected row it requires the [rule](pack/rule.receipt.json), [ink](pack/ink.receipt.json) and [selected surface](pack/selected.receipt.json). It checks the query, plan terms, allowed object, source path and complete byte range.
- **Replay** uses [five original notes](notes) in an isolated temporary directory. It runs Box 0.1.2 build and export with only the files scope, pins the exported bytes in MCP 0.2.4 over stdio, calls `knolo_verify`, `knolo_search` and `knolo_get`, then exports redacted receipts with CLI 6.2.11. New receipt IDs, timing and bundle hashes can differ. The image pin, selected objects and answers must match. Keep a fresh run with `npm run replay -- --out attempt` in a new directory.

A receipt checks retrieval integrity. It does not certify the claim, the publisher or the calculation. The expected pin comes from the revision you choose to trust. Redaction leaves the public query text visible.

This example follows the [pack sharing](../../docs/guides/pack-share-mount.md), [receipt](../../docs/guides/receipt-bundle.md) and [citation](../../docs/guides/verified-answer.md) guides. The code, fictional board, notes and generated pack are [Apache-2.0](LICENSE). Created with OpenAI Codex assistance for [challenge #294](https://github.com/HiveForensics-AI/knolo-core/issues/294).
