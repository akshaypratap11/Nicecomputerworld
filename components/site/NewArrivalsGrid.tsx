"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { CatalogLaptop } from "@/lib/catalog/helpers";
import { LaptopCard } from "./LaptopCard";

export interface NewArrivalsGridProps {
  laptops: CatalogLaptop[];
  siteUrl?: string;
}

export function NewArrivalsGrid({ laptops, siteUrl }: NewArrivalsGridProps) {
  const prefersReducedMotion = useReducedMotion();

  if (laptops.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
      {laptops.map((laptop, index) => prefersReducedMotion ? (
        <div key={laptop.id}>
          <LaptopCard laptop={laptop} siteUrl={siteUrl} />
        </div>
      ) : (
        <motion.div
          key={laptop.id}
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.35, delay: (index % 8) * 0.035, ease: "easeOut" }}
        >
          <LaptopCard laptop={laptop} siteUrl={siteUrl} />
        </motion.div>
      ))}
    </div>
  );
}
