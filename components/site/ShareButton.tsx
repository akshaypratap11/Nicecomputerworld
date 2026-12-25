"use client";

import * as React from "react";
import { Share2 } from "lucide-react";
import { Button, useToast } from "@/components/ui";

export interface ShareButtonProps {
  title: string;
  url?: string;
}

export function ShareButton({ title, url }: ShareButtonProps) {
  const { toast } = useToast();
  const [busy, setBusy] = React.useState(false);

  const handleShare = async () => {
    const shareUrl =
      url || (typeof window !== "undefined" ? window.location.href : "");
    if (!shareUrl) return;

    setBusy(true);
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ title, url: shareUrl });
      } else if (
        typeof navigator !== "undefined" &&
        navigator.clipboard?.writeText
      ) {
        await navigator.clipboard.writeText(shareUrl);
        toast({
          variant: "accent",
          title: "Link copied",
          description: "Share this laptop page with anyone.",
        });
      } else {
        toast({
          variant: "default",
          title: "Copy link from address bar",
          description: shareUrl,
        });
      }
    } catch (err) {
      // Ignore user cancellation from native share sheet
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      toast({
        variant: "error",
        title: "Could not share link",
        description: "Copy the URL from your browser address bar.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      loading={busy}
      leftIcon={<Share2 className="h-4 w-4" />}
      onClick={handleShare}
      aria-label={`Share ${title}`}
    >
      Share
    </Button>
  );
}
