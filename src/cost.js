// Per-run usage and cost, summed over every model call.
export function createMeter(model) {
  const totals = { calls: 0, promptTokens: 0, completionTokens: 0, reasoningTokens: 0 };
  return {
    add(usage = {}) {
      totals.calls += 1;
      totals.promptTokens += usage.prompt_tokens ?? 0;
      totals.completionTokens += usage.completion_tokens ?? 0;
      totals.reasoningTokens += usage.completion_tokens_details?.reasoning_tokens ?? 0;
    },
    totalTokens: () => totals.promptTokens + totals.completionTokens,
    snapshot(price) {
      const costUsd = price ? (totals.promptTokens * price.input + totals.completionTokens * price.output) / 1e6 : null;
      return { model, ...totals, costUsd };
    },
  };
}

export const costOf = (promptTokens, completionTokens, price) =>
  price ? (promptTokens * price.input + completionTokens * price.output) / 1e6 : null;
