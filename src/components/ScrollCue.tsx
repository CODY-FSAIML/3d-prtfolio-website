interface ScrollCueProps {
  hidden: boolean;
}

export function ScrollCue({ hidden }: ScrollCueProps) {
  return (
    <div className={`scroll-cue${hidden ? ' is-hidden' : ''}`} aria-hidden="true">
      <span className="scroll-cue-label">Scroll to Ride</span>
      <span className="scroll-cue-line" />
    </div>
  );
}
