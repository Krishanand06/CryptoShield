# Student guide

## The question

When an exponent is private, elapsed time can reveal information that the intended output does not directly expose. The research question is whether a regular exponentiation schedule reduces the measured class difference under a specified compiler, optimization level and CPU, and what runtime overhead accompanies it.

## First three minutes

1. Open **Prototype**. Enter any supported nonnegative base and exponent and a positive modulus. Click **Calculate and compare**. The answers and modular operation counts come from the three traces.
2. Use the **Native timing comparison** panel on the same page. Type a pair of weights from 1 to 32. Enter 16 in both fields to compare bit patterns while holding weight constant. The native runs keep the modulus and public-base distributions controlled across classes.
3. After a run, review **Measured comparison** directly under the controls. The result summary uses the current dataset and its actual platform, class labels, mean gap and Welch t. Use **Dataset JSON** under **Timing evidence** to save the full dataset before the seminar. Re-import that JSON to display its evidence later.

## Three algorithms

All three compute bᵈ mod n. Read the bits of d from most significant to least significant. With prefix p, appending bit x produces prefix 2p+x.

- **Square-and-multiply** squares the current residue to reach b²ᵖ. A 1 bit adds multiplication by b. For width w and Hamming weight h, there are w+h modular operations.
- **Square-and-multiply-always** computes the square and its product with b for each bit, then selects the next accumulator. There are 2w modular operations. The native implementation uses an unsigned all-zero or all-one mask. The compiler and target still determine what executes. A dummy result may be discarded, which motivates safe-error fault analysis. This lab discusses the risk and collects timing measurements.
- **Montgomery powering ladder** maintains the pair (bᵖ, bᵖ⁺¹) modulo n. A swap before and after the arithmetic selects which register gets squared. When x=0, the pair advances to (b²ᵖ, b²ᵖ⁺¹). When x=1, it advances to (b²ᵖ⁺¹, b²ᵖ⁺²). Each bit costs two modular operations and two conditional swaps in this formulation. The name describes the powering schedule. We use ordinary modular arithmetic, and we make no claim about fault immunity.

At the end of 101, p=5, so every trace should return 3⁵ mod 7 = 5. The visualizer uses BigInt and checks against independently computed right-to-left modular powering. The native library is checked against Python's three-argument `pow`. Browser layout and animation time provide no evidence about native execution.

## What the experiment controls

Every native exponent is unsigned 32-bit and has bit 31 set. The first three comparisons fix the number of 1 bits. The 16/16 comparison fixes bit 30 to 0 in class A and 1 in class B while randomizing the remaining positions subject to Hamming weight. The public modulus is 2³¹−1, and each randomly drawn public base is used once per class within each algorithm and session. In a given build, all three methods share the same modular multiplication. Live runs use an unsigned 64-bit product and fixed-modulus reduction. The Phase 2 study also compiles a 31-round shift-and-add variant using unsigned 32-bit arithmetic. Each round selects the addend with a mask and reduces the sum. Comparing the schedules under both arithmetic choices lets us examine the timing and cost of each design on the measured target.

The browser sends run settings to FastAPI and polls the job ID. Python passes arrays to the compiled C library via `ctypes`. The backend compiles a fresh library, checks 25 boundary and 10,000 random cases per algorithm, warms each routine, and measures randomized input order. A single observation times a batch of 64 calls with the same base and exponent in native C. Chart units are batch duration divided by 64. Raw JSON stores the integer batch duration as `ns`; CSV spells it `batch_elapsed_ns`. The batch makes a coarse timer more useful, while repeated calls emphasize warmed execution and include dispatch, a volatile output store and timer costs. Timings reflect this measurement protocol. The seed controls input and order, rather than scheduler or hardware effects. Sessions generate fresh inputs and have separate warm-up passes, even when collected in the same process on one host.

## Reading the graphs

- **Distribution** shows class occupancy of shared timing bins. The chart clips extreme values for readability and reports the number outside its plotted window. Raw data and statistics retain them.
- **Mean and median** show different centers. A large mean shift with a smaller median shift can arise from a tail or rare interruption.
- **Box plot** shows quartiles with whiskers at the observed minimum and maximum. Inspect the summary table when extremes compress the plot.
- **Running Welch** shows how the signed t-statistic evolves in acquisition order. Positive means class B took longer on average. A magnitude of 4.5 is an exploratory flag in this lab. Repeated looks, several comparisons and temporal dependence affect interpretation. Zero variance yields an inconclusive statistic.
- **Confidence interval** uses Welch–Satterthwaite degrees of freedom for the pooled difference in means. It assumes independent observations. Interleaving, paired public bases and shared machine conditions can create dependence, so check session-specific effect sizes and collect independent sessions before claiming a result.
- **Overhead** compares a method's pooled median to the S&M pooled median in the same dataset. Compare overhead and observed effects together. Low t is compatible with a small effect or inadequate power.

The Phase 2 study also reports mean overhead against S&M within each session, averaged across sessions. It randomizes the order within balanced blocks of 250 batches per class. The summary reports the mean class difference for those blocks and the interval across fresh-process session estimates. Use the study table for the report and the interactive graphs to illustrate the underlying distributions.

## Compiler evidence and validation

Cinal (2026), DOI 10.1007/s13389-026-00394-y, documents compiler-generated conditional carry paths on particular Xtensa hardware. Compare the two supplied 64-bit addition routines and the actual local compiler output. A local ARM64 or x86-64 assembly listing illustrates compilation for that architecture. A verified reproduction of the paper would require the relevant Xtensa toolchain and hardware evidence.

Check whether instructions depend on public loop counters, the public base, or the secret exponent. Inspect the masks, swaps and shared modular arithmetic. Branch-free source alone leaves compiler and processor behavior unresolved. The lab's Welch screen, upstream dudect, Memcheck-based secret tracking, and symbolic Binsec/Rel have distinct assumptions and answer different questions.

## Addressing the professor's feedback

| Feedback | What to demonstrate |
| --- | --- |
| Textbook comparison | Add the ladder and compare all three paths before examining measured overhead and effect size. |
| Dummy operations and selection | Explain discarded S&MA products, show the mask and compiled code, and discuss the scope of fault claims. |
| Easy classes | Compare 8/24 with 12/20, 15/17 and equal-weight 16/16. Explain why the last comparison isolates a different class property from total weight. |
| Validation tools | Explain the measurement and verification differences. Record actual tool availability and runs. |
| Technical accuracy | Present exact settings, raw provenance and assumptions, and revise the Phase 1 wording in your own prose. |
| One platform | Compare the Apple ARM64 pilot with the supplied native Linux x86-64 runs and state the differences in compiler and sampling protocol. |

## Limits and report discussion

Use the pilot to explain the interface and [Phase 2 results](docs/phase2-results.md) for measured findings. Record sample size, optimization levels, class definitions, session plan, and threshold before collecting further report data. Treat the native timings as evidence about the bundled toy kernels under the recorded conditions. The evidence covers native ARM64 and x86-64 timing and compile-only 32-bit x86 carry inspection. Xtensa, OpenSSL and induced-fault measurements remain outside the experimental scope.
