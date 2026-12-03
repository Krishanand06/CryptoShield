#include <string.h>
#include <stdio.h>
#define DUDECT_IMPLEMENTATION
#include "dudect.h"

extern uint32_t sm(uint32_t, uint32_t);
extern uint32_t sma(uint32_t, uint32_t);
extern uint32_t ladder(uint32_t, uint32_t);
static uint32_t (*selected)(uint32_t, uint32_t);
static volatile uint32_t sink;
typedef struct { uint32_t b, d; } sample;

uint8_t do_one_computation(uint8_t *data) {
    sample input;
    memcpy(&input, data, sizeof input);
    sink = selected(input.b, input.d);
    return (uint8_t)sink;
}
void prepare_inputs(dudect_config_t *config, uint8_t *data, uint8_t *classes) {
    for (size_t i = 0; i < config->number_measurements; ++i) {
        sample input = { 0 };
        randombytes((uint8_t *)&input, sizeof input);
        classes[i] = randombit();
        input.d |= UINT32_C(0x80000000);
        if (classes[i] == 0) input.d = UINT32_C(0x800001ff);
        memcpy(data + i * sizeof input, &input, sizeof input);
    }
}
int main(int argc, char **argv) {
    if (argc != 2) return 2;
    selected = strcmp(argv[1], "sm") == 0 ? sm : strcmp(argv[1], "sma") == 0 ? sma : ladder;
    dudect_config_t config = { .chunk_size = sizeof(sample), .number_measurements = 20000 };
    dudect_ctx_t context;
    dudect_init(&context, &config);
    dudect_state_t result = DUDECT_NO_LEAKAGE_EVIDENCE_YET;
    for (int i = 0; i < 10 && result == DUDECT_NO_LEAKAGE_EVIDENCE_YET; ++i)
        result = dudect_main(&context);
    dudect_free(&context);
    puts(result == DUDECT_LEAKAGE_FOUND ? "Leakage detected by dudect." :
         "Inconclusive: no leakage detected within the bounded dudect run.");
    return result == DUDECT_LEAKAGE_FOUND ? 10 : 0;
}
