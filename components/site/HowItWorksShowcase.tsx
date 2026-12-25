"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarCheck, Laptop, Store } from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Browse online",
    description:
      "Check laptops on display with clear processor, RAM, storage, and screen details.",
    icon: Laptop,
    accent: "from-indigo-500/12 to-sky-500/10",
  },
  {
    number: "02",
    title: "Hold or book a visit",
    description:
      "Reserve a unit free for 24 hours or pick a time slot to inspect it at our counter.",
    icon: CalendarCheck,
    accent: "from-violet-500/12 to-fuchsia-500/10",
  },
  {
    number: "03",
    title: "Test and buy in store",
    description:
      "Check the keyboard, screen, and condition in person before paying at the shop.",
    icon: Store,
    accent: "from-emerald-500/12 to-teal-500/10",
  },
] as const;

export function HowItWorksShowcase() {
  const prefersReducedMotion = useReducedMotion();
  const [activeMobileStep, setActiveMobileStep] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    if (prefersReducedMotion || paused) return;
    const timer = window.setInterval(() => {
      setActiveMobileStep((prev) => (prev + 1) % STEPS.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [paused, prefersReducedMotion]);

  return (
    <div className="relative mt-8">
      {/* Connecting timeline line on desktop */}
      <div
        className="pointer-events-none absolute left-10 right-10 top-10 hidden h-px bg-gradient-to-r from-transparent via-[#D8D8E0] to-transparent md:block"
        aria-hidden="true"
      />

      {/* Mobile animated spotlight cards */}
      <ol
        className="relative flex flex-col gap-4 md:hidden"
        onTouchStart={() => setPaused(true)}
      >
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isActive = activeMobileStep === idx;

          if (prefersReducedMotion) {
            return (
              <li key={step.number}>
                <div className="relative flex flex-col overflow-hidden rounded-[22px] border border-[#EAECF4] bg-white p-5 shadow-[0_10px_24px_-16px_rgba(41,72,255,0.16)]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E5E5EA] bg-[#FAFAFC] text-ink">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold tracking-wider text-muted/80">
                      STEP {step.number}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {step.description}
                  </p>
                </div>
              </li>
            );
          }

          return (
            <motion.li
              key={step.number}
              initial={{ opacity: 0, x: idx % 2 === 0 ? -24 : 24, scale: 0.96 }}
              whileInView={{ opacity: 1, x: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              animate={{
                scale: isActive ? 1.015 : 1,
                y: isActive ? -2 : 0,
              }}
              whileTap={{ scale: 0.985 }}
              transition={{
                duration: 0.45,
                delay: idx * 0.08,
                ease: [0.22, 1, 0.36, 1],
                scale: { type: "spring", stiffness: 320, damping: 24 },
              }}
              onClick={() => {
                setPaused(true);
                setActiveMobileStep(idx);
              }}
            >
              <div
                className={`relative flex flex-col overflow-hidden rounded-[22px] border bg-white p-5 transition-colors duration-300 ${
                  isActive
                    ? "border-[#2948FF]/50 shadow-[0_18px_36px_-16px_rgba(41,72,255,0.28)]"
                    : "border-[#EAECF4] shadow-[0_8px_22px_-18px_rgba(41,72,255,0.12)]"
                }`}
              >
                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${step.accent} transition-opacity duration-500 ${
                    isActive ? "opacity-100" : "opacity-0"
                  }`}
                  aria-hidden="true"
                />

                <div className="relative flex items-center justify-between">
                  <motion.span
                    animate={{
                      rotate: isActive ? [0, -6, 6, 0] : 0,
                      scale: isActive ? 1.06 : 1,
                    }}
                    transition={{ duration: 0.45 }}
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border transition-colors duration-300 ${
                      isActive
                        ? "border-[#2948FF] bg-[#2948FF] text-white shadow-[0_8px_18px_-6px_rgba(41,72,255,0.55)]"
                        : "border-[#E5E5EA] bg-[#FAFAFC] text-ink"
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </motion.span>

                  <span
                    className={`font-mono text-xs font-bold tracking-wider transition-colors duration-300 ${
                      isActive ? "text-[#2948FF]" : "text-muted/80"
                    }`}
                  >
                    STEP {step.number}
                  </span>
                </div>

                <h3 className="relative mt-4 font-display text-lg font-bold tracking-tight text-ink">
                  {step.title}
                </h3>
                <p className="relative mt-1.5 text-sm leading-relaxed text-muted">
                  {step.description}
                </p>

                {isActive ? (
                  <motion.span
                    layoutId="mobile-step-indicator"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="absolute bottom-0 left-6 right-6 h-[3px] rounded-full bg-gradient-to-r from-[#2948FF] via-[#6366F1] to-[#2948FF]"
                    aria-hidden="true"
                  />
                ) : null}
              </div>
            </motion.li>
          );
        })}
      </ol>

      {/* Desktop grid — unchanged */}
      <ol className="relative hidden grid-cols-3 gap-6 md:grid">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const card = (
            <div className="group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-[#EAECF4] bg-white p-6 shadow-[0_10px_26px_-18px_rgba(41,72,255,0.14)] transition-[border-color,box-shadow] duration-300 hover:border-[#2948FF]/45 hover:shadow-[0_20px_36px_-18px_rgba(41,72,255,0.22)]">
              <div
                className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${step.accent} opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
                aria-hidden="true"
              />

              <div className="relative flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E5E5EA] bg-[#FAFAFC] text-ink shadow-[var(--shadow-soft)] transition-transform duration-300 group-hover:scale-105 group-hover:bg-ink group-hover:text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs font-bold tracking-wider text-muted/80">
                  STEP {step.number}
                </span>
              </div>

              <h3 className="relative mt-5 font-display text-lg font-bold tracking-tight text-ink">
                {step.title}
              </h3>
              <p className="relative mt-2 text-sm leading-relaxed text-muted">
                {step.description}
              </p>
            </div>
          );

          if (prefersReducedMotion) {
            return <li key={step.number}>{card}</li>;
          }

          return (
            <motion.li
              key={step.number}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              whileHover={{ y: -4 }}
              transition={{
                duration: 0.4,
                delay: idx * 0.08,
                ease: [0.22, 1, 0.36, 1],
                y: { type: "spring", stiffness: 340, damping: 24 },
              }}
            >
              {card}
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
