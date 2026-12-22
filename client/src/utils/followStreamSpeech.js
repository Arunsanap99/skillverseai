// Read the receiver's playout level without opening a second Web Audio sink.
export async function followStreamSpeech(pc, durationMs, cancelled) {
  const receiver = pc?.getReceivers().find(r => r.track?.kind === 'audio');
  if (!receiver?.getStats) return false;
  const start = performance.now();
  let first = 0, last = 0, energy;
  while (!cancelled()) {
    const now = performance.now();
    const stats = await receiver.getStats();
    for (const report of stats.values()) {
      if (report.type !== 'inbound-rtp') continue;
      if (report.audioLevel > 0.008 || report.totalAudioEnergy - energy > 0.00001) {
        first ||= now;
        last = now;
      }
      energy = report.totalAudioEnergy;
    }
    if (!first && (now - start > 4500 || receiver.track.readyState === 'ended')) return false;
    if (first && now - last > 420 && now - first >= durationMs - 350) return true;
    if (first && now - first > durationMs * 2 + 3500) return true;
    await new Promise(resolve => setTimeout(resolve, 60));
  }
  return false;
}

export function alignReceivers(pc) {
  let timer, stopped = false;
  const update = async () => {
    if (stopped || pc.signalingState === 'closed') return;
    try {
      const video = pc.getReceivers().find(r => r.track?.kind === 'video');
      if (!video || !('jitterBufferTarget' in video)) return;
      const stats = await pc.getStats();
      const videoReport = [...stats.values()].find(r => r.type === 'inbound-rtp' && r.kind === 'video');
      for (const report of stats.values()) {
        if (report.type !== 'inbound-rtp' || report.kind !== 'audio' || !report.jitterBufferEmittedCount) continue;
        const delay = 1000 * report.jitterBufferDelay / report.jitterBufferEmittedCount;
        const previous = video.jitterBufferTarget || 0;
        const offset = videoReport?.estimatedPlayoutTimestamp - report.estimatedPlayoutTimestamp;
        // Use buffer estimates only until both tracks have RTCP clock reports.
        const desired = Number.isFinite(offset) ? previous + offset * 0.4 : delay;
        const target = Math.max(40, Math.min(800, Math.round(desired)));
        // Limit changes so a sudden audio delay doesn't freeze the portrait.
        if (Math.abs(target - previous) > 18) {
          video.jitterBufferTarget = previous + Math.max(-100, Math.min(100, target - previous));
        }
      }
    } catch { return; }
    if (!stopped) timer = setTimeout(update, 300);
  };
  update();
  return () => { stopped = true; clearTimeout(timer); };
}
