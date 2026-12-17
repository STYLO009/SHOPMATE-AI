/**
 * Ambient light field — the fixed backdrop every glass surface refracts.
 *
 * Pure markup + CSS (no JS, no canvas, no WebGL): four soft radial orbs
 * drift on compositor-only transforms behind a faint prism grid. Kept
 * deliberately cheap because the whole page renders on top of it.
 */

export default function AmbientBackground() {
  return (
    <div className="ambient" aria-hidden="true">
      <span className="ambient-orb ambient-orb-1" />
      <span className="ambient-orb ambient-orb-2" />
      <span className="ambient-orb ambient-orb-3" />
      <span className="ambient-orb ambient-orb-4" />
      <div className="ambient-grid" />
    </div>
  );
}
