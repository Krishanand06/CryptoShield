# Verification and evidence

## Tested environment

Apple M5 · ARM64 · macOS · Apple Clang 21 · Python 3.12 · Node 22. The backend ran in FastAPI/Uvicorn on loopback. The bundled result was measured on this CPU with Apple Clang `-O2`. The work was verified locally.

## Checks performed

- Production Vite build, TypeScript check and Node arithmetic test passed. The arithmetic test checks 1,056 base/exponent/modulus combinations against direct BigInt powers, verifies operation counts, and checks the ladder invariant after each completed bit.
- Five Python checks passed. Native trials covered all four class comparisons and `-O0`, `-O2` and `-O3`. Each build checks 10,025 inputs against Python `pow` for each kernel. Tests checked compiler assembly, import consistency, malformed input rejection and raw CSV/JSON persistence.
- Browser checks covered synthetic bit toggles, all three outputs for 3⁵ mod 7, changing the exponent, invalid modulus, navigation, stepping forward and backward, reset, play and pause, and a keyboard seminar transition.
- Started live HW 15/17 and equal-weight 16/16 jobs from the app. The 15/17 run produced 3,600 observations and the equal-weight run produced 1,200 observations. The browser displayed their genuinely measured values. Opened all four chart modes, verified exported CSV and JSON row by row against the saved 15/17 run, and checked 64 exported SVG histogram-bin counts against the backend. Re-imported the JSON and loaded the bundled pilot in both Experiment Lab and Seminar mode.
- Generated real ARM64 carry listing from the browser. Checked the tool availability states, findings table, and a 400 response for an invalid compiler request.
- Inspected desktop at 1280 × 720 and checked responsive layout at 390 and 320 pixels. Fixed the narrow navigation overflow and a chart toolbar icon sizing issue. Reduced motion is covered by CSS and Motion's preference hook. Browser tooling did not emulate the OS preference.

## Bundled pilot

`results/seminar-pilot.json` and `results/seminar-pilot.csv` retain 9,600 batch observations across two sessions, all three algorithms, and the HW 8/24 comparison. The chart divides the batch duration by 64. In the saved pilot, t was 64.71 for square-and-multiply, 0.43 for square-and-multiply-always, and −0.79 for the ladder, using the B − A sign convention. Only the baseline crossed the exploratory ±4.5 threshold in this pilot. Those results depend on this host, inputs, build and acquisition protocol.

## Evidence still to collect

The original verification above used an ARM64 CPU. The [Phase 2 extension](phase2-results.md) adds native Linux x86-64 timing with GCC and an x86-32 compile-only carry example. Xtensa hardware, OpenSSL and induced faults remain outside the experimental scope. The upstream dudect and Memcheck harnesses require external dependencies. The latest host status is recorded in the supplied validation JSON. Binsec/Rel is covered by the literature comparison.

## Evaluator walkthrough revision

Browser-verified 7¹³ mod 19 = 7 across all three traces, with operation counts of 7, 8 and 8. The same input carried into Algorithm Studio. A live 11/19 custom run produced native evidence, and the evaluator notes download used the measured classes and results.

## Live demo revision

The demo now places the math and native controls side by side at desktop widths, with the measured comparison underneath. Browser-verified a 1,200 px usable demo width at a 1,280 px viewport and a fresh live 15/17 run. In that short test, the baseline had a mean gap of +11.17 ns and t = 3.27, below the exploratory threshold. This was a software verification run.
