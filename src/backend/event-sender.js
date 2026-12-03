// The one channel a run writes its events to (AR-001). `emit` never throws and never rejects; events go out in order; after the first failed
// send (the page is gone) the rest are dropped and `closed` says so. `flush` waits for what was accepted and never rejects.
export function createEventSender(session) {
  let chain = Promise.resolve();
  const state = { closed: false };
  const emit = (event) => {
    if (state.closed) return;
    let text;
    try { text = JSON.stringify(event); } catch { return; }
    chain = chain.then(() => (state.closed ? undefined : session.send(text))).catch(() => { state.closed = true; });
  };
  return { emit, flush: () => chain, get closed() { return state.closed; } };
}
