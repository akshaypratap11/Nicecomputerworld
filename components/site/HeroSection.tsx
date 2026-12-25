"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  Store,
} from "lucide-react";
import { buttonVariants } from "@/components/ui";
import { HeroDeskIllustration } from "./HeroDeskIllustration";
import { WhatsAppIcon } from "./WhatsAppIcon";

export interface HeroSectionProps {
  whatsAppUrl: string;
}

const TRUST_ITEMS = [
  { icon: Clock, label: "Free 24-hour hold" },
  { icon: Store, label: "Test before you buy" },
  { icon: ShieldCheck, label: "Verified warranty" },
];

export function HeroSection({ whatsAppUrl }: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  const motionProps = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section className="relative overflow-hidden bg-white">
      {/* Soft periwinkle wave accent on the bottom-right matching reference */}
      <div
        className="pointer-events-none absolute -bottom-24 right-[-10%] h-[420px] w-[65%] rounded-[100%] bg-[#F2F4FF] blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#F5F7FF] blur-2xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-6 pb-8 sm:px-6 sm:pt-12 sm:pb-12 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-0">
          <div className="relative z-10 order-1 lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:self-end">
            <motion.h1
              {...motionProps(0)}
              className="max-w-xl font-display text-[36px] font-extrabold leading-[1.32] tracking-[-0.015em] text-[#0F172A] sm:text-[50px] lg:text-[56px]"
            >
              Find your next laptop.{" "}
              <span className="mt-1.5 inline-block rounded-full bg-[#2948FF] px-5 py-0.5 leading-[1.15] tracking-normal text-white shadow-[0_12px_28px_-10px_rgba(41,72,255,0.55)]">
                Try it first.
              </span>
            </motion.h1>

            <motion.p
              {...motionProps(0.12)}
              className="mt-5 max-w-md text-sm leading-6 tracking-[0.01em] text-[#475569] sm:mt-6 sm:text-base sm:leading-7"
            >
              Compare real models, check the details, and get hands-on in store before you decide.
            </motion.p>
          </div>

          <motion.div
            {...(prefersReducedMotion
              ? {}
              : {
                  initial: { opacity: 0, y: 14 },
                  animate: { opacity: 1, y: 0 },
                  transition: {
                    duration: 0.48,
                    delay: 0.1,
                    ease: [0.22, 1, 0.36, 1] as const,
                  },
                })}
            className="relative z-10 order-2 lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1"
          >
            <HeroDeskIllustration />
          </motion.div>

          <motion.div
            {...motionProps(0.18)}
            className="relative z-10 order-3 flex flex-col gap-3 sm:flex-row sm:items-center lg:col-span-6 lg:col-start-1 lg:row-start-2 lg:mt-7 lg:self-start"
          >
            <Link
              href="/laptops"
              className={buttonVariants({
                variant: "primary",
                size: "lg",
                className:
                  "h-11 w-full rounded-[10px] bg-[#0A0A0D] px-6 text-white shadow-[0_8px_20px_-10px_rgba(10,10,13,0.45)] hover:bg-[#1F1F24] sm:w-auto",
              })}
            >
              <span>Browse laptops</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
            </Link>
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className:
                  "h-11 w-full rounded-[10px] border-[#3B5BDB]/70 !bg-white bg-none px-6 !text-[#0A0A0D] hover:!bg-[#F5F7FF] sm:w-auto",
              })}
            >
              <WhatsAppIcon className="h-5 w-5 shrink-0" />
              <span>WhatsApp us</span>
            </a>
          </motion.div>
        </div>

        <motion.ul
          {...motionProps(0.24)}
          className="mx-auto mt-7 grid max-w-6xl grid-cols-3 divide-x divide-[#EEF0F6] rounded-full border border-[#EAECF4] bg-white px-2 py-2.5 text-[10px] font-semibold text-[#0F172A] shadow-[0_10px_30px_-14px_rgba(41,72,255,0.12)] sm:mt-10 sm:px-6 sm:py-4 sm:text-[13px]"
        >
          {TRUST_ITEMS.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="inline-flex items-center justify-center gap-1 px-1 text-center leading-tight sm:gap-2.5 sm:px-3"
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-[#2948FF] sm:h-4 sm:w-4" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
