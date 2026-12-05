"use client";

import { useEffect, useState } from "react";

function left(endsAt: string) {
  const ms = Math.max(0, new Date(endsAt).getTime() - Date.now());
  const h = Math.floor(ms / 3_600_000), m = Math.floor((ms % 3_600_000) / 60_000);
  return ms ? `${h}h ${m}m left to vote` : "Voting has closed";
}

export function Countdown({ endsAt }: { endsAt: string }) {
  const [text, setText] = useState(() => left(endsAt));
  useEffect(() => { const t = setInterval(() => setText(left(endsAt)), 30_000); return () => clearInterval(t); }, [endsAt]);
  const closes = new Date(endsAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  return (
    <div>
      <p className="text-lg font-bold tabular-nums" suppressHydrationWarning>{text}</p>
      <p className="text-xs text-muted">Voting closes {closes} UTC</p>
    </div>
  );
}
