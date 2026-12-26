# The Architect of the Unseen

The orchestral recording is absent. A 136-second original instrumental was requested from OpenAI Sound for this portfolio. Local retrieval failed certificate validation. No commercial license or attribution determination has been made for the unavailable recording.

For a local master, put a rights-cleared, gapless MP3 at `src/audio/architect-of-the-unseen.mp3` before building. Target 128 kbps for 120 to 175 seconds and keep the actual file below 3 MB. Record the supplier, commercial permission and attribution terms here before publishing. Check the loop seam on target browsers.

Vite resolves the optional file at build time. An HTML audio element streams it when sound is enabled, through the same gain and context as the procedural effects. Sound defaults to on and remembers an explicit mute. Browsers may require a gesture before playback. Without the file there is no music request. The existing engine and new synthesized cues use no downloaded samples or third-party recordings.
