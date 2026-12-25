import type { Metadata } from "next";
import { StyleguideShowcase } from "./styleguide-showcase";

export const metadata: Metadata = {
  title: "Styleguide",
  description:
    "Design tokens, typography, spacing, and reusable UI components.",
};

export default function StyleguidePage() {
  return <StyleguideShowcase />;
}
