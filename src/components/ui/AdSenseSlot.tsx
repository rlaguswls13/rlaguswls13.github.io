"use client";

import { useEffect, useRef } from "react";

export type AdSensePlacement = "sidebar" | "in-article" | "bottom";

type AdSenseSlotProps = {
  client: string | null;
  slot: string | null;
  placement: AdSensePlacement;
  className?: string;
};

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdSenseSlot({ client, slot, placement, className }: AdSenseSlotProps) {
  const insRef = useRef<HTMLModElement>(null);
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!client || !slot || pushedRef.current) return;
    const ins = insRef.current;
    if (!ins) return;
    if (ins.dataset.adsbygoogleStatus) {
      pushedRef.current = true;
      return;
    }
    if (ins.getBoundingClientRect().width <= 0) return;

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // Ignore AdSense client/blocker errors so article rendering stays intact.
    }
  }, [client, slot]);

  if (!client || !slot) return null;

  const isInArticle = placement === "in-article";
  const shellClassName = ["ad-slot-shell", `ad-slot-${placement}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <aside className={shellClassName} aria-label="광고" data-ad-placement={placement}>
      <span className="ad-slot-label" aria-hidden="true">AD</span>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={isInArticle ? { display: "block", textAlign: "center" } : { display: "block" }}
        data-ad-client={client}
        data-ad-slot={slot}
        {...(isInArticle
          ? { "data-ad-layout": "in-article", "data-ad-format": "fluid" }
          : { "data-ad-format": "auto", "data-full-width-responsive": "true" })}
      />
    </aside>
  );
}
