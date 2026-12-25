import type { Metadata } from "next";
import { ReviewsClient } from "@/components/admin/ReviewsClient";
import { requireAdminPermission } from "@/lib/auth/guards";
import { getAdminReviews } from "@/lib/data/admin-step8";

export const metadata: Metadata = {
  title: "Reviews Moderation",
};

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  await requireAdminPermission("reviews");
  const { reviews, error } = await getAdminReviews();

  return <ReviewsClient reviews={reviews} error={error} />;
}
