#define _POSIX_C_SOURCE 200809L
#include <stdint.h>
#include <stddef.h>
#include <time.h>

#define MOD UINT32_C(2147483647)

#ifdef CRYPTOSHIELD_SHIFT_ADD
/* Operands are reduced. The top bit of diff indicates unsigned underflow
 * because the unreduced sum is at most 2 * MOD - 2. */
static uint32_t addmod(uint32_t a, uint32_t b) {
    uint32_t sum = a + b;
    uint32_t diff = sum - MOD;
    return diff + (MOD & (UINT32_C(0) - (diff >> 31)));
}

static uint32_t mulmod(uint32_t a, uint32_t b) {
    uint32_t result = 0;
    for (unsigned i = 0; i < 31; ++i) {
        uint32_t mask = UINT32_C(0) - (b & 1u);
        result = addmod(result, a & mask);
        a = addmod(a, a);
        b >>= 1;
    }
    return result;
}
#else
/* Products fit in uint64_t for this fixed toy modulus. */
static uint32_t mulmod(uint32_t a, uint32_t b) {
    return (uint32_t)(((uint64_t)a * b) % MOD);
}
#endif
static void swap(uint32_t *a, uint32_t *b, uint32_t bit) {
    uint32_t diff = (*a ^ *b) & (UINT32_C(0) - bit);
    *a ^= diff;
    *b ^= diff;
}

uint32_t sm(uint32_t b, uint32_t d) {
    uint32_t r = 1;
    b %= MOD;
    for (int i = 31; i >= 0; --i) {
        r = mulmod(r, r);
        if ((d >> i) & 1u) r = mulmod(r, b);
    }
    return r;
}
uint32_t sma(uint32_t b, uint32_t d) {
    uint32_t r = 1;
    b %= MOD;
    for (int i = 31; i >= 0; --i) {
        uint32_t square = mulmod(r, r);
        uint32_t product = mulmod(square, b);
        uint32_t mask = UINT32_C(0) - ((d >> i) & 1u);
        r = (square & ~mask) | (product & mask);
    }
    return r;
}
uint32_t ladder(uint32_t b, uint32_t d) {
    uint32_t r0 = 1, r1 = b % MOD;
    for (int i = 31; i >= 0; --i) {
        uint32_t bit = (d >> i) & 1u;
        swap(&r0, &r1, bit);
        r1 = mulmod(r0, r1);
        r0 = mulmod(r0, r0);
        swap(&r0, &r1, bit);
    }
    return r0;
}

typedef uint32_t (*routine)(uint32_t, uint32_t);
static volatile uint32_t sink;
static uint64_t now_ns(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (uint64_t)t.tv_sec * UINT64_C(1000000000) + (uint64_t)t.tv_nsec;
}
void measure(unsigned algorithm, const uint32_t *bases, const uint32_t *secrets,
             uint64_t *elapsed, size_t count, unsigned repetitions) {
    static const routine functions[] = {sm, sma, ladder};
    routine volatile f = functions[algorithm];
    for (size_t i = 0; i < count; ++i) {
        uint64_t start = now_ns();
        for (unsigned repeat = 0; repeat < repetitions; ++repeat)
            sink = f(bases[i], secrets[i]);
        elapsed[i] = now_ns() - start;
    }
}
