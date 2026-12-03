# CryptoShield — The Timing Lab

Same math. Different time. Hidden leakage.

A local research application for the BITS Pilani Dubai cryptography seminar. It separates explanatory operation counts, native measurements, and compiler evidence. Open **Prototype** to enter your own base, exponent and modulus and run the native comparison on the same screen. **Algorithm trace** shows individual operations. **Validation** shows compiler output, tool availability and platform limits. **Timing evidence** displays charts and exports beneath the measured comparison.

## Run locally

Use Python 3.12 (or a compatible Python 3.10+ release), a C compiler (Clang or GCC), and a terminal on macOS, Linux, or WSL. The production frontend is included, so Node.js is needed only to change or rebuild it.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m backend.server
```

Open [http://127.0.0.1:8765](http://127.0.0.1:8765). Stop with Ctrl+C. To use a different port, run `python -m backend.server --port 8877`. On macOS, install Xcode Command Line Tools if a compiler is missing. On Ubuntu/WSL, install `build-essential` and `python3-venv`. Apple's `gcc` command may identify itself as Clang. Check the reported compiler version rather than relying on the executable name.

To edit or rebuild the client with Node 22.12+:

```sh
npm ci
npm run typecheck
npm run build
```

Run checks with `python -m unittest discover -s backend/tests -v` and `npm test`.

## Demonstrate the prototype

1. In **Prototype**, enter base 3, exponent 5, and modulus 7. Compare the answers and operation counts.
2. Select **Compare all** in Algorithm Studio. Advance three rounds for 3⁵ mod 7 and check that each produces 5.
3. In the native timing panel, enter the weights you want to compare and run the measurement. The histogram and Welch statistic appear beneath the measured comparison. Then change the comparison to HW 15 vs 17 or equal-weight 16 vs 16.
4. In Validation, generate the carry assembly and compare a second optimization level. Identify the architecture and distinguish a public loop branch from a secret-dependent branch.
5. Summarize what was measured, where the evidence is limited, and what a second host or verification tool would add.

The bundled Apple ARM64 pilot and saved 15-versus-17 run are in `results/`. To display either, select **Import dataset** and choose its JSON file. After the initial Python dependency installation, the local prototype can run without internet access. New native datasets are stored as JSON and CSV in `results/`. CSV timings are batches of 64 calls. CSV preserves raw batch duration, while JSON includes metadata and raw rows. Importing a dataset checks its schema and recomputes charts from raw data. SVG exports the currently selected figure.

## Run the Phase 2 study

Run the study from the project root. It compares both modular multiplication implementations across all four class pairs. The default is three fresh worker processes per comparison, each measuring 10,000 batches per class and algorithm. Set aside a few minutes and close other CPU-intensive applications.

```sh
python -m backend.study --compiler gcc --output results/my-study
python -m backend.validation --compiler gcc --output results/my-validation
```

Use `--compiler clang` on a machine with Clang. The study accepts `--opt=-O0`, `--opt=-O2`, and `--opt=-O3`. Select `--cases 15/17 16/16` to focus on the close and equal-weight comparisons. Each command expects a new output directory. Open a study dataset in the app using **Import dataset**, or read the aggregate and per-session statistics in `summary.json`. The browser comparison continues to use the wide-arithmetic build for live interactive runs. See [Phase 2 results](docs/phase2-results.md) for the supplied measurements and assembly review.

## Optional validation tools

The **Security tools** tab can invoke the bundled wide-arithmetic harnesses if their external dependencies are available. The validation command records tool status, logs, and provenance for both arithmetic implementations on supported hosts. See `results/x86-64-gcc-validation/validation.json` for the supplied validation status.

- **dudect on Linux x86-64**. Clone [upstream dudect](https://github.com/oreparaz/dudect), record its commit, and copy its `src/dudect.h` to `native/vendor/dudect.h`. Restart the lab. Run from **Validation → Security tools**, or compile with `cc -O2 -std=gnu11 -I native/vendor native/dudect_check.c native/engine.c -lm -o /tmp/cryptoshield-dudect` and run `/tmp/cryptoshield-dudect sm`. The harness uses fixed versus random exponents and a bounded number of upstream batches. Its results are separate from the lab's matched-class Welch analysis.
- **Valgrind Memcheck / ctgrind method on supported Linux or WSL**. Install the Valgrind binary and headers, for example `sudo apt install valgrind` on Ubuntu. Restart the app. Alternatively, compile with `cc -O2 -std=c11 -g native/taint_check.c native/engine.c -o /tmp/cryptoshield-taint` and run `valgrind --tool=memcheck --error-exitcode=10 /tmp/cryptoshield-taint sm`. Inspect the diagnostics. A clean run covers the exercised inputs and instructions only. [Original ctgrind](https://github.com/agl/ctgrind).
- **Binsec/Rel**. The application compares its methodology using the [project documentation](https://github.com/binsec/Rel). No Binsec results are included.

See [STUDENT_GUIDE.md](STUDENT_GUIDE.md) for how to interpret the evidence, and [docs/verification.md](docs/verification.md) for the checks and platform scope.
