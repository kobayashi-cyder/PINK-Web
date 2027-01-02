# PINK finite self-improvement — standalone educational example

This is a standalone CPU-only research demonstration of constrained self-improvement. It does **not** include a production PINK application, private implementation, external benchmark material, model weights, or private datasets.

## What the example does

A small typed DSL generates bounded arithmetic, interval, unit, aggregation, ordering, and structural predicate trees. A fixed interpreter evaluates candidates against separate **synthetic author fixtures**. A candidate must improve both training and internal validation while retaining all previous passing cases and all regression cases. Ambiguous best candidates, repeated candidates, budget exhaustion, and failures stop or reject. Neither generated source code nor a shell command is executed.

The standalone adapter performs stable CPU sorting only, preserves equal-item original order and signed-zero positions, and rejects unsupported inputs. No WASM binary, host telemetry, network, external package, installation, or production update is needed.

## Reproduce in an isolated folder

Requires an existing trusted Node.js runtime (tested on Node 24.24.0). In a new copy of this directory, with no generated output files already present:

    node qa-public-cpu-sort.cjs
    node qa-self-improvement02.cjs

The second command writes synthetic test reports into the working directory with exclusive creation; use a fresh copy for another run. The included Python fixture script regenerates the synthetic data if desired, in a **separate** new folder; the fixed JSON fixtures are already included. No dependency installation is required.

## Author test results for this public variant

- CPU adapter: 64 checks, no WASM calls.
- DSL controller: 6,461 checks; 78 schema cases (7 valid and 71 held).
- Fixed main synthetic cases: training 8/36 → 36/36; internal validation 6/33 → 33/33; regression 21/21 unchanged.
- Six accepted finite DSL rules; 306 candidate attempts; 25,740 synthetic evaluations; 4,004 CPU sort calls. The example uses known OP slots and a fixed grammar, not arbitrary algorithm invention.
- Ambiguity scenarios and incomplete-budget scenarios reject adoption. Source files remain unchanged.

The full author summary is public-author-summary.json. These are **author-designed finite tests**, not an independent blind evaluation. The public CPU-only adapter is a distinct variant, so other-version evaluation scores do not transfer to it. This does not establish universal capability, production readiness, model training, a SWE-bench score, or improved device performance.

## Related guarded research (aggregate only)

A separate synthetic regression study enumerated 398 known cases and 18 proposed improvement tasks. It retained the known baseline and stopped without adopting any unimplemented proposal. This public example includes no source, receipts, raw records, or independent test material from that study. Its aggregate evidence is not a claim about the standalone example.

This repository example does not grant production or external execution rights. Keep it separated from any real application, user data, or live workflow.
