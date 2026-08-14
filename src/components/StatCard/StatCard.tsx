import { FlipableCard } from "../FlipableCard/FlipableCard";
import { CardFace, type StatCardSide } from "./CardFace";

export type { StatCardSide };

interface StatCardProps {
  front: StatCardSide;
  back: StatCardSide;
  flipped: boolean;
  onFlip: () => void;
}

export function StatCard({ front, back, flipped, onFlip }: StatCardProps) {
  return (
    <FlipableCard
      flipped={flipped}
      front={<CardFace side={front} onFlip={onFlip} flipLabel="Vis tabell" />}
      back={<CardFace side={back} onFlip={onFlip} flipLabel="Vis graf" />}
    />
  );
}
