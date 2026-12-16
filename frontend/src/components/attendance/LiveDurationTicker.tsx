"use client";

import { useEffect, useState } from "react";
import { formatDurationMinutes } from "@/lib/format";

interface LiveDurationTickerProps {
  checkIn: string | null;
  checkOut: string | null;
  workingMinutes: number;
}

function computeElapsedMinutes(checkInIso: string, nowMs: number): number {
  const startMs = new Date(checkInIso).getTime();
  if (Number.isNaN(startMs)) return 0;
  return Math.max(0, Math.floor((nowMs - startMs) / 60_000));
}

export function LiveDurationTicker({
  checkIn,
  checkOut,
  workingMinutes,
}: LiveDurationTickerProps) {
  const isActiveShift = Boolean(checkIn && !checkOut);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!isActiveShift) return;

    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);

    return () => clearInterval(timer);
  }, [isActiveShift]);

  if (!checkIn) {
    return <span>{formatDurationMinutes(workingMinutes)}</span>;
  }

  if (checkOut) {
    return <span>{formatDurationMinutes(workingMinutes)}</span>;
  }

  const elapsed = computeElapsedMinutes(checkIn, nowMs);
  return (
    <span className="inline-flex items-center gap-1.5 text-primary">
      <span>{formatDurationMinutes(elapsed)}</span>
      <span className="text-[11px] font-medium text-muted">(live)</span>
    </span>
  );
}
