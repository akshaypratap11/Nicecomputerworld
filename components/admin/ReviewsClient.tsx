"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Star } from "lucide-react";
import { Badge, Button, Card, CardContent, useToast } from "@/components/ui";
import { setReviewApprovedAction } from "@/app/admin/step8-actions";
import type { AdminReviewItem } from "@/lib/data/admin-step8";

export interface ReviewsClientProps {
  reviews: AdminReviewItem[];
  error: string | null;
}

export function ReviewsClient({ reviews, error }: ReviewsClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const toggleApproval = async (review: AdminReviewItem) => {
    setBusyId(review.id);
    const res = await setReviewApprovedAction(review.id, !review.isApproved);
    setBusyId(null);

    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not update review",
        description: res.error ?? "Please try again.",
      });
      return;
    }

    toast({
      variant: "accent",
      title: !review.isApproved ? "Review approved" : "Review hidden",
    });
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Reviews moderation
        </h1>
        <p className="mt-1 text-sm text-muted">
          Only approved reviews appear on public laptop pages (owner only).
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-card)] border border-[#F3C6C6] bg-[#FDECEC] p-5 text-sm text-[#991B1B]"
        >
          {error}
        </div>
      ) : reviews.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted">
            No customer reviews submitted yet.
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {reviews.map((review) => (
            <Card key={review.id}>
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-ink">{review.name}</span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-medium text-ink">
                      <Star
                        className="h-3.5 w-3.5 fill-accent text-accent"
                        aria-hidden="true"
                      />
                      {review.rating}/5
                    </span>
                    <Badge
                      variant={review.isApproved ? "accent" : "outline"}
                      size="sm"
                      dot
                    >
                      {review.isApproved ? "Approved" : "Hidden"}
                    </Badge>
                  </div>
                  {review.laptopLabel ? (
                    <p className="mt-1 text-xs font-medium text-muted">
                      {review.laptopLabel}
                    </p>
                  ) : null}
                  {review.body ? (
                    <p className="mt-2 text-sm leading-relaxed text-ink/90">
                      {review.body}
                    </p>
                  ) : null}
                </div>

                <Button
                  type="button"
                  variant={review.isApproved ? "outline" : "primary"}
                  size="sm"
                  loading={busyId === review.id}
                  leftIcon={
                    review.isApproved ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )
                  }
                  onClick={() => void toggleApproval(review)}
                >
                  {review.isApproved ? "Hide" : "Approve"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
