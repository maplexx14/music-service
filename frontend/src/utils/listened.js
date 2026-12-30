// TimeRanges excludes seek gaps, stalls and pauses. Replays of the same
// interval count once for completion. Never infer listening from the playhead.
export function playedSeconds(audio) {
  const ranges = audio?.played
  let seconds = 0
  for (let i = 0; i < (ranges?.length || 0); i++) {
    const length = ranges.end(i) - ranges.start(i)
    if (Number.isFinite(length) && length > 0) seconds += length
  }
  return seconds
}
