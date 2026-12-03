#include <stdint.h>

/* Natural wide addition vs explicit word decomposition.
 * Both compute (a + b) mod 2^64. Inspect the actual target assembly. */
uint64_t wide_add(uint64_t a, uint64_t b) {
    return a + b;
}

uint64_t word_add(uint64_t a, uint64_t b) {
    uint32_t x = (uint32_t)a;
    uint32_t lo = x + (uint32_t)b;
    uint32_t hi = (uint32_t)(a >> 32) + (uint32_t)(b >> 32) + (uint32_t)(lo < x);
    return ((uint64_t)hi << 32) | lo;
}
