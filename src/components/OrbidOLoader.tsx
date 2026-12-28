import { useEffect, useState } from 'react';

type Props = {
  /** Rendered width/height in px (the O scales from its 100-unit viewBox). */
  size?: number;
  className?: string;
  /** Faint full-ring track behind the sweeping stroke. */
  track?: boolean;
  label?: string;
};

/**
 * The Orbid O as a loading indicator.
 *
 * The ring sweeps ANTI-CLOCKWISE from the top edge of the golden dot, travels
 * the long way around the O, and stops at the dot's bottom edge — then the
 * cycle restarts. The dot never moves and is never covered; it always owns
 * the gap. Same geometry as the brand mark: circle centre (50,50) r 34,
 * stroke 18, dot r 11 at (74.04, 25.96).
 *
 * Colour follows the CSS `color` property (currentColor), so callers set it
 * for their surface.
 */
export function OrbidOLoader({ size = 44, className = '', track = true, label = 'Loading' }: Props) {
  return (
    <span
      className={`orbid-o-loader ${className}`.trim()}
      style={{ width: size, height: size }}
      role="status"
      aria-label={label}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        {track && <circle className="orbid-o-track" cx="50" cy="50" r="34" strokeWidth="18" />}
        <path
          className="orbid-o-sweep"
          d="M 58.8 17.16 A 34 34 0 1 0 82.84 41.2"
          pathLength={100}
        />
        <circle className="orbid-o-dot" cx="74.04" cy="25.96" r="11" />
      </svg>
    </span>
  );
}

type ScreenProps = {
  /** While true the glass popup is on screen; false hides it after `holdMs`. */
  show: boolean;
  /** Text under the O inside the glass popup. */
  label?: string;
  /** Keep the popup on screen this long after `show` flips false, so fast
      responses never flash. */
  holdMs?: number;
  /** Only display if `show` is still true after this long — so quick loads
      never show it at all (the "slow network" case only). */
  showDelayMs?: number;
};

/**
 * Full-screen transparent waiting layer with a small frosted-glass popup
 * holding the Orbid O. The page behind stays fully visible and untouched —
 * nothing is dimmed or blocked from view — this exists for slow requests.
 */
export function OrbidOScreenLoader({ show, label = 'Loading…', holdMs = 350, showDelayMs = 0 }: ScreenProps) {
  const [mounted, setMounted] = useState(show);
  const [visible, setVisible] = useState(show && showDelayMs === 0);

  useEffect(() => {
    if (!show) {
      const timer = window.setTimeout(() => setVisible(false), holdMs);
      return () => window.clearTimeout(timer);
    }
    if (showDelayMs > 0) {
      const timer = window.setTimeout(() => setVisible(true), showDelayMs);
      return () => window.clearTimeout(timer);
    }
    setVisible(true);
    return undefined;
  }, [show, holdMs, showDelayMs]);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      return undefined;
    }
    const timer = window.setTimeout(() => setMounted(false), 260);
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!mounted) return null;

  return (
    <div className={`orbid-o-veil${visible ? '' : ' is-out'}`} role="status" aria-live="polite" aria-label={label}>
      <div className="orbid-o-glass">
        <OrbidOLoader size={46} />
        {label ? <span className="orbid-o-glass-label">{label}</span> : null}
      </div>
    </div>
  );
}
