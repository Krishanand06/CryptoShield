# Phase 2 timing study

## Research question

How much do square-and-multiply-always (S&MA) and the Montgomery powering ladder reduce timing differences between synthetic exponent classes, and what do they cost in runtime? Test that comparison with both the same wide multiplication used by the interactive prototype and a fixed-round shift-and-add alternative.

## Protocol

- The executable kernels all compute modular powers using the modulus 2³¹−1 and unsigned 32-bit exponents with the top bit set. Compare Hamming weights 8/24, 12/20 and 15/17. In the equal-weight 16/16 comparison, class A has bit 30 clear and class B has bit 30 set.
- Each study condition uses three sequential, fresh Python worker processes. Each process recompiles the C library, verifies 10,025 base/exponent pairs per algorithm against Python's `pow`, and warms up each algorithm before acquisition. Within a session, each algorithm sees both classes with identical public bases. The order is randomized within each 500-observation block, with 250 observations from each class. Both arithmetic variants use the same generated inputs for a given session.
- Each class contributes 10,000 timed batches per algorithm and session. A batch contains 64 identical native calls measured by `CLOCK_MONOTONIC`. Divide raw batch durations by 64 for the plotted nanoseconds per call. No outliers were removed from the statistics.
- The signed mean gap is class B minus class A. The study first computes the class gap for each balanced block, then averages the block gaps within each session. The reported study gap is the mean of the three session estimates. Its 95% interval uses Student's t across those estimates with two degrees of freedom. Per-session block intervals are exploratory because adjacent blocks may be correlated. The pooled Welch statistic is a screening measure. Multiple comparisons, scheduler noise, and the shared CPU affect its interpretation.
- Mean overhead is calculated within each session as 100 × (algorithm mean / S&M mean − 1) under the same arithmetic and class comparison. The table averages those ratios. The original web charts also display pooled median overhead.

## Native Linux x86-64 results

The study ran on the host-reported **AMD EPYC 9V74 80-Core Processor** with **gcc (Debian 14.2.0-19) 14.2.0** at `-O2`. It retained **1,440,000 timed batches** across the eight study conditions. See `results/x86-64-gcc/summary.json` for per-session gaps, t statistics, and intervals. The raw batch times are in the corresponding JSON and CSV files.

| Arithmetic | HW A/B | Schedule | Mean ns/call | Mean gap ns | 95% session interval ns | Pooled Welch t | Mean overhead |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| wide | 8/24 | S&M | 184.30 | +63.63 | [+52.55, +74.71] | +14.26 | +0.00% |
| wide | 8/24 | S&MA | 263.67 | -5.61 | [-36.22, +25.01] | -1.52 | +43.12% |
| wide | 8/24 | Ladder | 159.09 | +1.33 | [-1.26, +3.92] | +1.07 | -13.38% |
| wide | 12/20 | S&M | 184.07 | +31.22 | [+25.65, +36.80] | +17.51 | +0.00% |
| wide | 12/20 | S&MA | 263.07 | -0.77 | [-19.18, +17.65] | -0.26 | +42.88% |
| wide | 12/20 | Ladder | 166.91 | -0.65 | [-2.71, +1.41] | -0.15 | -9.30% |
| wide | 15/17 | S&M | 183.59 | +7.74 | [-0.43, +15.92] | +2.98 | +0.00% |
| wide | 15/17 | S&MA | 263.15 | +1.38 | [-2.66, +5.42] | +0.43 | +43.40% |
| wide | 15/17 | Ladder | 170.26 | -0.05 | [-20.05, +19.95] | -0.02 | -7.20% |
| wide | 16/16 | S&M | 183.15 | -1.43 | [-4.50, +1.64] | -1.00 | +0.00% |
| wide | 16/16 | S&MA | 258.74 | +2.46 | [-7.20, +12.12] | +1.66 | +41.29% |
| wide | 16/16 | Ladder | 166.57 | +1.32 | [-15.30, +17.94] | +0.58 | -9.06% |
| shift-add | 8/24 | S&M | 2803.80 | +830.48 | [+714.20, +946.76] | +76.53 | +0.00% |
| shift-add | 8/24 | S&MA | 3409.26 | +12.17 | [-30.15, +54.48] | +0.97 | +21.69% |
| shift-add | 8/24 | Ladder | 3546.77 | -64.81 | [-241.46, +111.84] | -2.40 | +26.53% |
| shift-add | 12/20 | S&M | 2750.44 | +428.77 | [+323.17, +534.37] | +37.49 | +0.00% |
| shift-add | 12/20 | S&MA | 3353.68 | -2.44 | [-58.71, +53.84] | -0.21 | +22.01% |
| shift-add | 12/20 | Ladder | 3409.99 | -0.48 | [-36.57, +35.61] | -0.05 | +24.08% |
| shift-add | 15/17 | S&M | 2712.42 | +104.29 | [+37.87, +170.71] | +7.98 | +0.00% |
| shift-add | 15/17 | S&MA | 3417.76 | -2.35 | [-67.98, +63.28] | -0.15 | +26.00% |
| shift-add | 15/17 | Ladder | 3471.83 | -32.44 | [-116.95, +52.06] | -1.97 | +28.01% |
| shift-add | 16/16 | S&M | 2792.03 | -30.46 | [-132.64, +71.72] | -1.41 | +0.00% |
| shift-add | 16/16 | S&MA | 3373.27 | -6.49 | [-35.17, +22.19] | -0.45 | +20.87% |
| shift-add | 16/16 | Ladder | 3566.78 | +13.13 | [-117.21, +143.47] | +0.59 | +27.76% |

With wide arithmetic, the S&M baseline showed clear class gaps at HW 8/24 and 12/20. At HW 15/17, its +7.74 ns mean gap was below the exploratory |t| = 4.5 threshold, and the three-session interval included zero. The shift-and-add build had a larger absolute gap for S&M at that same comparison, reaching +104.29 ns. Both regular schedules stayed below the threshold in every x86-64 condition. The equal-weight comparison also stayed below it for S&M. These outcomes describe the tested class differences and the sensitivity of this experiment.

At HW 15/17, moving from wide to shift-and-add arithmetic increased the mean runtime of each schedule by roughly 13–20 times. Within the wide build, the ladder averaged 7.20% below the S&M baseline and S&MA averaged 43.40% above it. Operation counts alone give an incomplete account of throughput on the tested compiler and CPU.

## Comparison with Apple ARM64

The original Apple M5 run used Apple Clang 21 at `-O2`, wide arithmetic, two sessions, and 1,000 batches per class and algorithm for HW 15/17. The native x86-64 results used GCC, more samples, and balanced-block acquisition. The comparison provides evidence from two architectures, with compiler, host environment, and acquisition design all varying.

| Schedule | ARM64 gap ns | ARM64 Welch t | x86-64 gap ns | x86-64 Welch t |
| --- | ---: | ---: | ---: | ---: |
| S&M | +5.99 | +12.35 | +7.74 | +2.98 |
| S&MA | +0.49 | +0.60 | +1.38 | +0.43 |
| Ladder | -0.29 | -0.43 | -0.05 | -0.02 |

## Compiler inspection

The GCC listings under `results/x86-64-gcc-validation/` cover `-O0`, `-O2`, and `-O3`. In the wide-arithmetic `-O2` listing for S&M, `bt` tests an exponent bit and the following `jnc` skips the multiplication when the bit is clear. The S&MA listing uses arithmetic masks and a loop branch controlled by the loop counter. The ladder uses register-to-register conditional moves for the swaps and a counter-controlled branch for the exponent loop. In the `-O2` shift-and-add build, the additional multiplication loops run for a fixed count. GCC strength-reduces the wide build's fixed-modulus remainder to multiplications and shifts. These observations apply to the reviewed listings. Timing still depends on the CPU's behavior, including the behavior of instructions without conditional branches.

The 32-bit x86 GCC carry listing shows both `wide_add` and `word_add` using `addl`/`adcl` to propagate a carry without a conditional jump. This is compile-only evidence on x86. Cinal's paper analyzes compiler-generated carry paths on Xtensa and provides the motivation to inspect real target instructions. [Cinal (2026), *On timing side channels in “constant-time implementations”*](https://doi.org/10.1007/s13389-026-00394-y)

## Validation scope

The recorded tool status is **unavailable** for upstream dudect and Valgrind/Memcheck. Run the validation command in the README on a host with the required upstream header and Valgrind executable to collect those results. The bundled Welch measurements and compiler listings supply separate evidence. The conclusions cover local timing under the stated inputs, CPU and compiler conditions. Formal verification, production cryptographic implementations, Xtensa execution, and fault injection remain unmeasured.
