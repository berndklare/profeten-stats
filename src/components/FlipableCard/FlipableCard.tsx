import { type ReactNode, useState } from "react";
import styles from "./FlipableCard.module.css";

interface FlipableCardProps {
  flipped: boolean;
  front: ReactNode;
  back: ReactNode;
}

/**
 * Generic flip-card mechanic — no stat-specific knowledge. Tracks a spin
 * count (adjusted during render, not in an effect, per React's "adjusting
 * state when a prop changes" pattern) so the card always rotates the same
 * direction rather than snapping back the way it came when toggled off.
 */
export function FlipableCard({ flipped, front, back }: FlipableCardProps) {
  const [spins, setSpins] = useState(0);
  const [prevFlipped, setPrevFlipped] = useState(flipped);

  if (flipped !== prevFlipped) {
    setPrevFlipped(flipped);
    setSpins((count) => count + 1);
  }

  const frontActive = spins % 2 === 0;

  return (
    <div className={styles.wrapper}>
      <div
        className={styles.rotator}
        style={{ transform: `rotateY(${spins * 180}deg)` }}
      >
        <div
          className={styles.face}
          style={{ pointerEvents: frontActive ? "auto" : "none" }}
          inert={!frontActive}
        >
          {front}
        </div>
        <div
          className={`${styles.face} ${styles.faceBack}`}
          style={{ pointerEvents: frontActive ? "none" : "auto" }}
          inert={frontActive}
        >
          {back}
        </div>
      </div>
    </div>
  );
}
