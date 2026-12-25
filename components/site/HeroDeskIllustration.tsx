"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";

/**
 * Full unclipped desk illustration matching the reference design.
 */
export function HeroDeskIllustration() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
      transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
      className="relative mx-auto w-full max-w-[540px] select-none"
    >
      <Image
        src="/hero-desk-complete.png"
        alt="Illustration of a person testing a laptop at a desk"
        width={496}
        height={378}
        priority
        className="h-auto w-full object-contain"
      />
    </motion.div>
  );
}
