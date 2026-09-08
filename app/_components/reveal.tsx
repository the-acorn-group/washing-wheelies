"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  children: React.ReactNode;
  /** ms delay before this element animates in (handy for stagger) */
  delay?: number;
  /** vertical translation when hidden, in px */
  distance?: number;
  /** override the default 0px 0px -10% 0px rootMargin */
  rootMargin?: string;
  className?: string;
};

export function Reveal({
  children,
  delay = 0,
  distance = 12,
  rootMargin = "0px 0px -10% 0px",
  className = "",
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      // No observer (a very old browser): reveal the node directly rather than
      // routing through state, there is nothing left to animate for.
      node.style.transform = "none";
      node.style.opacity = "1";
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold: 0.05 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <div
      ref={ref}
      style={{
        transform: visible ? "translateY(0)" : `translateY(${distance}px)`,
        opacity: visible ? 1 : 0,
        transitionDelay: visible ? `${delay}ms` : "0ms",
      }}
      className={`transition-[transform,opacity] duration-[700ms] ease-out motion-reduce:transition-none motion-reduce:transform-none motion-reduce:opacity-100 ${className}`}
    >
      {children}
    </div>
  );
}
