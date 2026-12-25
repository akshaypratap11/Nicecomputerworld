"use client";

import * as React from "react";
import { Bell, Calendar, MessageCircle, MessageSquareText, Phone, Store } from "lucide-react";
import { Button, Modal, buttonVariants } from "@/components/ui";
import { siteConfig } from "@/lib/site-config";
import type { BranchAvailability } from "@/lib/data/product";
import {
  EnquiryForm,
  HoldForm,
  StockAlertForm,
  VisitForm,
} from "./LeadForms";

export type LeadModalKind = "hold" | "notify" | "visit" | "enquiry";

export interface ProductActionsProps {
  laptopId: string;
  laptopName: string;
  isComingSoon: boolean;
  isOutOfStock: boolean;
  branches: BranchAvailability[];
  whatsAppUrl: string;
}

const MODAL_TITLES: Record<LeadModalKind, string> = {
  hold: "Hold at store",
  notify: "Notify me when available",
  visit: "Book a store visit",
  enquiry: "Ask a query",
};

export function ProductActions({
  laptopId,
  laptopName,
  isComingSoon,
  isOutOfStock,
  branches,
  whatsAppUrl,
}: ProductActionsProps) {
  const [modalAction, setModalAction] = React.useState<LeadModalKind | null>(
    null
  );

  const showNotify = isComingSoon || isOutOfStock;
  const primaryKind: LeadModalKind = showNotify ? "notify" : "hold";
  const primaryLabel = showNotify ? "Notify me" : "Hold at store";
  const PrimaryIcon = showNotify ? Bell : Store;

  const holdBranches = branches.map((b) => ({
    id: b.branchId,
    name: b.branchName,
    address: b.address,
    inStock: b.inStock,
  }));

  return (
    <>
      {/* Main action cluster */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Button
            variant="primary"
            size="lg"
            leftIcon={<PrimaryIcon className="h-4 w-4" />}
            onClick={() => setModalAction(primaryKind)}
          >
            {primaryLabel}
          </Button>
          <Button
            variant="outline"
            size="lg"
            leftIcon={<Calendar className="h-4 w-4" />}
            onClick={() => setModalAction("visit")}
          >
            Book a visit
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <Button
            variant="outline"
            size="md"
            leftIcon={<MessageSquareText className="h-4 w-4" />}
            onClick={() => setModalAction("enquiry")}
          >
            Ask a query
          </Button>
          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
          <a
            href={siteConfig.phoneLink}
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Call</span>
          </a>
        </div>
      </div>

      {/* Mobile sticky bottom action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface px-2 py-2.5 shadow-[var(--shadow-elevated)] md:hidden">
        <div className="mx-auto flex max-w-md items-center gap-1.5">
          <Button
            variant="outline"
            size="md"
            className="h-11 flex-1 gap-1 px-1.5 text-[11px]"
            leftIcon={<MessageSquareText className="h-3.5 w-3.5" />}
            onClick={() => setModalAction("enquiry")}
          >
            Query
          </Button>
          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp about ${laptopName}`}
            className={buttonVariants({
              variant: "outline",
              size: "md",
              className: "h-11 flex-1 gap-1 px-1.5 text-[11px]",
            })}
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
          <a
            href={siteConfig.phoneLink}
            aria-label="Call store"
            className={buttonVariants({
              variant: "outline",
              size: "md",
              className: "h-11 flex-1 gap-1 px-1.5 text-[11px]",
            })}
          >
            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Call</span>
          </a>
          <Button
            variant="primary"
            size="md"
            className="h-11 flex-1 px-1.5 text-[11px]"
            onClick={() => setModalAction(primaryKind)}
          >
            {showNotify ? "Notify" : "Hold"}
          </Button>
        </div>
      </div>

      {/* Shared modal rendering real Supabase-backed forms */}
      <Modal
        open={modalAction !== null}
        onClose={() => setModalAction(null)}
        title={modalAction ? MODAL_TITLES[modalAction] : "Request"}
        description={laptopName}
      >
        {modalAction === "enquiry" ? (
          <EnquiryForm
            laptopId={laptopId}
            laptopName={laptopName}
            onClose={() => setModalAction(null)}
          />
        ) : modalAction === "hold" ? (
          <HoldForm
            laptopId={laptopId}
            laptopName={laptopName}
            branches={holdBranches}
            onClose={() => setModalAction(null)}
          />
        ) : modalAction === "visit" ? (
          <VisitForm
            laptopId={laptopId}
            laptopName={laptopName}
            branches={holdBranches}
            onClose={() => setModalAction(null)}
          />
        ) : modalAction === "notify" ? (
          <StockAlertForm
            laptopId={laptopId}
            laptopName={laptopName}
            onClose={() => setModalAction(null)}
          />
        ) : null}
      </Modal>
    </>
  );
}
