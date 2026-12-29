"use client";

import * as React from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

export interface AnimatedProductCardProps {
  children: React.ReactNode;
  className?: string;
}

const SPRING_CONFIG = { stiffness: 320, damping: 26, mass: 0.6 };

/**
 * Wraps product cards with a subtle 3D cursor-reactive tilt,
 * soft radial spotlight sheen, and viewport entrance animation.
 * Automatically falls back to static rendering for reduced-motion users.
 */
export function AnimatedProductCard({
  children,
  className = "",
}: AnimatedProductCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const cardRef = React.useRef<HTMLElement>(null);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);
  const hoverOpacity = useMotionValue(0);

  const smoothX = useSpring(mouseX, SPRING_CONFIG);
  const smoothY = useSpring(mouseY, SPRING_CONFIG);
  const smoothOpacity = useSpring(hoverOpacity, { stiffness: 260, damping: 28 });

  const rotateX = useTransform(smoothY, [0, 1], [4.5, -4.5]);
  const rotateY = useTransform(smoothX, [0, 1], [-4.5, 4.5]);

  const spotlight = useMotionTemplate`radial-gradient(280px circle at ${spotX}% ${spotY}%, rgba(41, 72, 255, 0.1), rgba(99, 102, 241, 0.05) 48%, transparent 80%)`;

  const handleMouseMove = (event: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    mouseX.set(px);
    mouseY.set(py);
    spotX.set(px * 100);
    spotY.set(py * 100);
  };

  const handleMouseEnter = () => {
    if (!prefersReducedMotion) hoverOpacity.set(1);
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
    hoverOpacity.set(0);
  };

  if (prefersReducedMotion) {
    return (
      <article
        className={`group/card relative flex h-full flex-col overflow-hidden rounded-[22px] border border-[#EAECF4] bg-white transition-colors duration-200 hover:border-[#2948FF]/35 ${className}`}
      >
        {children}
      </article>
    );
  }

  return (
    <motion.article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      whileHover={{ y: -7, scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      transition={{
        duration: 0.4,
        ease: [0.22, 1, 0.36, 1],
        y: { type: "spring", stiffness: 380, damping: 24 },
        scale: { type: "spring", stiffness: 380, damping: 24 },
      }}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 900,
      }}
      className={`group/card relative flex h-full flex-col overflow-hidden rounded-[22px] border border-[#EAECF4] bg-white shadow-[0_10px_28px_-16px_rgba(41,72,255,0.14)] transition-[border-color,box-shadow] duration-300 hover:border-[#2948FF]/40 hover:shadow-[0_22px_40px_-18px_rgba(41,72,255,0.24)] ${className}`}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 rounded-[20px]"
        style={{ background: spotlight, opacity: smoothOpacity }}
      />
      {children}
    </motion.article>
  );
}
