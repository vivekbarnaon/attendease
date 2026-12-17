"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type RevealVariant =
  | "up"
  | "scale"
  | "fade"
  | "focus"
  | "slide-left"
  | "slide-right";

interface RevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  variant?: RevealVariant;
}

const HIDDEN_VARIANT_CLASSES: Record<RevealVariant, string> = {
  up: "translate-y-8 opacity-0",
  scale: "scale-[0.94] translate-y-4 opacity-0 blur-[3px]",
  fade: "opacity-0",
  focus: "translate-y-8 scale-[0.97] opacity-0 blur-[4px]",
  "slide-left": "-translate-x-6 opacity-0 blur-[2px]",
  "slide-right": "translate-x-6 opacity-0 blur-[2px]",
};

export function Reveal({
  children,
  className,
  delayMs = 0,
  variant = "focus",
}: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setIsVisible(true));
      return () => cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -48px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={cn(
        "transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform motion-reduce:translate-x-0 motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:opacity-100 motion-reduce:blur-none motion-reduce:transition-none",
        isVisible
          ? "translate-x-0 translate-y-0 scale-100 opacity-100 blur-0"
          : HIDDEN_VARIANT_CLASSES[variant],
        className
      )}
    >
      {children}
    </div>
  );
}
