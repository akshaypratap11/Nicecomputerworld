"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Laptop } from "lucide-react";

function LaptopPlaceholder({ message }: { message?: string }) {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-3 text-muted"
      aria-hidden="true"
    >
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-[var(--radius-card)] border border-line bg-surface text-ink/70">
        <Laptop className="h-7 w-7 stroke-[1.5]" />
      </span>
      {message ? (
        <span className="text-xs font-medium text-muted">{message}</span>
      ) : null}
    </div>
  );
}

const DynamicLaptop3D = dynamic(() => import("./Laptop3D"), {
  ssr: false,
  loading: () => <LaptopPlaceholder />,
});

class WebGLErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <LaptopPlaceholder message="In-store inspection ready" />;
    }
    return this.props.children;
  }
}

export function LaptopStage() {
  return (
    <div className="relative h-[250px] w-full overflow-hidden bg-transparent sm:h-[320px] md:h-[390px] lg:h-[420px]">
      <WebGLErrorBoundary>
        <DynamicLaptop3D />
      </WebGLErrorBoundary>
    </div>
  );
}
