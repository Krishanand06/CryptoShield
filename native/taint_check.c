#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <valgrind/memcheck.h>

extern uint32_t sm(uint32_t, uint32_t);
extern uint32_t sma(uint32_t, uint32_t);
extern uint32_t ladder(uint32_t, uint32_t);
int main(int argc, char **argv) {
    if (argc != 2) return 2;
    uint32_t (*selected)(uint32_t, uint32_t) =
        strcmp(argv[1], "sm") == 0 ? sm : strcmp(argv[1], "sma") == 0 ? sma : ladder;
    for (uint32_t i = 0; i < 16; ++i) {
        uint32_t d = UINT32_C(0x80000000) ^ (i * UINT32_C(2654435761));
        VALGRIND_MAKE_MEM_UNDEFINED(&d, sizeof d);
        uint32_t result = selected(127 + i, d);
        VALGRIND_MAKE_MEM_DEFINED(&result, sizeof result);
        printf("%u\n", result);
    }
    return 0;
}
