"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Info, MessageCircle } from "lucide-react";
import { Button, Input, Select, buttonVariants } from "@/components/ui";
import {
  submitEnquiryAction,
  submitHoldAction,
  submitStockAlertAction,
  submitVisitAction,
  type LeadActionState,
} from "@/app/actions/leads";
import { getWhatsAppUrl, siteConfig } from "@/lib/site-config";

const INITIAL_STATE: LeadActionState = {
  status: "idle",
  error: null,
};

function HoneypotField() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
    >
      <label htmlFor="website-field">Website</label>
      <input
        id="website-field"
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
      />
    </div>
  );
}

function FormErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[#F3C6C6] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#991B1B]"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function ConsentField({
  checked,
  onChange,
  disabled,
  error,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
  error?: string;
}) {
  const id = React.useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={id}
        className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted select-none"
      >
        <input
          id={id}
          name="consent"
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-[#0F5C4D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
        <span>
          Contact me about this request. See our{" "}
          <Link
            href="/privacy"
            className="font-medium text-accent underline underline-offset-2 hover:text-accent-hover"
          >
            privacy policy
          </Link>
          .
        </span>
      </label>
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-[#991B1B]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function LeadSuccessPanel({
  state,
  onClose,
}: {
  state: LeadActionState;
  onClose?: () => void;
}) {
  const waUrl = getWhatsAppUrl(state.whatsappMessage);

  return (
    <div
      role="status"
      className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-[#C7DDD6] bg-[#EAF3F0] p-5"
    >
      <div className="flex items-start gap-3">
        <CheckCircle2
          className="mt-0.5 h-5 w-5 shrink-0 text-accent"
          aria-hidden="true"
        />
        <div>
          <h3 className="font-display text-base font-semibold text-ink">
            Request received
          </h3>
          {state.reference ? (
            <p className="mt-1 font-mono text-xs font-medium text-accent">
              Reference: {state.reference}
            </p>
          ) : null}
          {state.summary ? (
            <p className="mt-2 text-sm leading-relaxed text-ink/90">
              {state.summary}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: "primary", size: "md" })}
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Continue on WhatsApp</span>
        </a>
        {onClose ? (
          <Button variant="outline" size="md" onClick={onClose}>
            Done
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function getTodayIstDate(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return "";
  }
}

/* -------------------------------------------------------------------------- */
/* 1. Enquiry Form                                                            */
/* -------------------------------------------------------------------------- */

export interface EnquiryFormProps {
  laptopId?: string;
  laptopName?: string;
  onClose?: () => void;
}

export function EnquiryForm({
  laptopId,
  laptopName,
  onClose,
}: EnquiryFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    submitEnquiryAction,
    INITIAL_STATE
  );
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [budget, setBudget] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [consent, setConsent] = React.useState(false);

  if (state.status === "success") {
    return <LeadSuccessPanel state={state} onClose={onClose} />;
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <HoneypotField />
      {laptopId ? <input type="hidden" name="laptopId" value={laptopId} /> : null}

      {laptopName ? (
        <div className="rounded-[var(--radius-control)] border border-line bg-bg px-3.5 py-2.5 text-sm">
          <span className="text-muted">Product: </span>
          <span className="font-medium text-ink">{laptopName}</span>
        </div>
      ) : null}

      <FormErrorBanner message={state.error} />

      <Input
        name="name"
        label="Full name"
        placeholder="e.g. Rohan Sharma"
        autoComplete="name"
        required
        disabled={isPending}
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={state.fieldErrors?.name}
      />

      <Input
        name="phone"
        type="tel"
        inputMode="tel"
        label="Mobile number"
        placeholder="10-digit number (e.g. 9876543210)"
        autoComplete="tel"
        required
        disabled={isPending}
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={state.fieldErrors?.phone}
      />

      <Input
        name="budget"
        label="Budget range (optional)"
        placeholder="e.g. Around 50k–60k"
        disabled={isPending}
        value={budget}
        onChange={(e) => setBudget(e.target.value)}
        error={state.fieldErrors?.budget}
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="enquiry-message" className="text-sm font-medium text-ink">
          Message{" "}
          <span className="text-[#991B1B]" aria-hidden="true">
            *
          </span>
        </label>
        <textarea
          id="enquiry-message"
          name="message"
          rows={3}
          required
          disabled={isPending}
          placeholder={
            laptopName
              ? `Ask about availability, warranty, or specifications for ${laptopName}…`
              : "Tell us what kind of product you need or your question…"
          }
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={state.fieldErrors?.message ? "true" : undefined}
          className="w-full rounded-[var(--radius-control)] border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/80 transition-colors duration-150 hover:border-ink/40 focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent disabled:cursor-not-allowed disabled:bg-[#F3F2EE] disabled:opacity-80"
        />
        {state.fieldErrors?.message ? (
          <p role="alert" className="text-xs font-medium text-[#991B1B]">
            {state.fieldErrors.message}
          </p>
        ) : null}
      </div>

      <ConsentField
        checked={consent}
        onChange={setConsent}
        disabled={isPending}
        error={state.fieldErrors?.consent}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        loading={isPending}
        loadingText="Sending query…"
      >
        Send query
      </Button>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Hold at Store Form (24 hours)                                           */
/* -------------------------------------------------------------------------- */

export interface HoldFormProps {
  laptopId: string;
  laptopName: string;
  branches: Array<{ id: string; name: string; address: string; inStock: boolean }>;
  onClose?: () => void;
}

export function HoldForm({
  laptopId,
  laptopName,
  branches,
  onClose,
}: HoldFormProps) {
  const defaultBranchId =
    branches.find((b) => b.inStock)?.id ?? branches[0]?.id ?? "";

  const [state, formAction, isPending] = React.useActionState(
    submitHoldAction,
    INITIAL_STATE
  );
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [branchId, setBranchId] = React.useState(defaultBranchId);
  const [consent, setConsent] = React.useState(false);

  if (state.status === "success") {
    return <LeadSuccessPanel state={state} onClose={onClose} />;
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <HoneypotField />
      <input type="hidden" name="laptopId" value={laptopId} />

      <div className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[#C7DDD6] bg-[#EAF3F0] px-3.5 py-3 text-xs leading-relaxed text-ink">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-accent"
          aria-hidden="true"
        />
        <span>
          <strong>No payment is needed.</strong> We hold{" "}
          <span className="font-medium">{laptopName}</span> for 24 hours, and
          the hold expires automatically if you do not visit.
        </span>
      </div>

      <FormErrorBanner message={state.error} />

      <Input
        name="name"
        label="Full name"
        placeholder="e.g. Rohan Sharma"
        autoComplete="name"
        required
        disabled={isPending}
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={state.fieldErrors?.name}
      />

      <Input
        name="phone"
        type="tel"
        inputMode="tel"
        label="Mobile number"
        placeholder="10-digit number (e.g. 9876543210)"
        autoComplete="tel"
        required
        disabled={isPending}
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={state.fieldErrors?.phone}
      />

      <Select
        name="branchId"
        label="Branch"
        required
        disabled={isPending || branches.length === 0}
        value={branchId}
        onChange={(e) => setBranchId(e.target.value)}
        error={state.fieldErrors?.branchId}
        placeholder={branches.length === 0 ? "No branches available" : "Select branch"}
        options={branches.map((branch) => ({
          value: branch.id,
          label: `${branch.name}${branch.inStock ? " (In stock)" : " (Out of stock)"}`,
          disabled: !branch.inStock,
        }))}
      />

      <ConsentField
        checked={consent}
        onChange={setConsent}
        disabled={isPending}
        error={state.fieldErrors?.consent}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        disabled={branches.length === 0}
        loading={isPending}
        loadingText="Placing hold…"
      >
        Hold for 24 hours
      </Button>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Visit Booking Form                                                      */
/* -------------------------------------------------------------------------- */

export interface VisitFormProps {
  laptopId?: string;
  laptopName?: string;
  branches: Array<{ id: string; name: string; address: string }>;
  onClose?: () => void;
}

export function VisitForm({
  laptopId,
  laptopName,
  branches,
  onClose,
}: VisitFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    submitVisitAction,
    INITIAL_STATE
  );
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [branchId, setBranchId] = React.useState(branches[0]?.id ?? "");
  const [visitDate, setVisitDate] = React.useState("");
  const [visitTime, setVisitTime] = React.useState("");
  const [consent, setConsent] = React.useState(false);

  const minDate = React.useMemo(() => getTodayIstDate(), []);

  if (state.status === "success") {
    return <LeadSuccessPanel state={state} onClose={onClose} />;
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <HoneypotField />
      {laptopId ? <input type="hidden" name="laptopId" value={laptopId} /> : null}

      {laptopName ? (
        <div className="rounded-[var(--radius-control)] border border-line bg-bg px-3.5 py-2.5 text-sm">
          <span className="text-muted">Product to inspect: </span>
          <span className="font-medium text-ink">{laptopName}</span>
        </div>
      ) : null}

      <FormErrorBanner message={state.error} />

      <Input
        name="name"
        label="Full name"
        placeholder="e.g. Rohan Sharma"
        autoComplete="name"
        required
        disabled={isPending}
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={state.fieldErrors?.name}
      />

      <Input
        name="phone"
        type="tel"
        inputMode="tel"
        label="Mobile number"
        placeholder="10-digit number (e.g. 9876543210)"
        autoComplete="tel"
        required
        disabled={isPending}
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={state.fieldErrors?.phone}
      />

      <Select
        name="branchId"
        label="Branch"
        required
        disabled={isPending || branches.length === 0}
        value={branchId}
        onChange={(e) => setBranchId(e.target.value)}
        error={state.fieldErrors?.branchId}
        placeholder={branches.length === 0 ? "No branches available" : "Select branch"}
        options={branches.map((branch) => ({
          value: branch.id,
          label: branch.name,
        }))}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          name="visitDate"
          type="date"
          label="Visit date (IST)"
          min={minDate || undefined}
          required
          disabled={isPending}
          value={visitDate}
          onChange={(e) => setVisitDate(e.target.value)}
          error={state.fieldErrors?.visitDate}
        />

        <Input
          name="visitTime"
          type="time"
          label="Visit time (IST)"
          required
          disabled={isPending}
          value={visitTime}
          onChange={(e) => setVisitTime(e.target.value)}
          error={state.fieldErrors?.visitTime}
          helperText={siteConfig.timings.map((t) => `${t.days}: ${t.hours}`).join(" · ")}
        />
      </div>

      <ConsentField
        checked={consent}
        onChange={setConsent}
        disabled={isPending}
        error={state.fieldErrors?.consent}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        disabled={branches.length === 0}
        loading={isPending}
        loadingText="Booking visit…"
      >
        Book visit
      </Button>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Stock Alert ("Notify me") Form                                          */
/* -------------------------------------------------------------------------- */

export interface StockAlertFormProps {
  laptopId: string;
  laptopName: string;
  onClose?: () => void;
}

export function StockAlertForm({
  laptopId,
  laptopName,
  onClose,
}: StockAlertFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    submitStockAlertAction,
    INITIAL_STATE
  );
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [consent, setConsent] = React.useState(false);

  if (state.status === "success") {
    return <LeadSuccessPanel state={state} onClose={onClose} />;
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <HoneypotField />
      <input type="hidden" name="laptopId" value={laptopId} />

      <p className="text-sm leading-relaxed text-muted">
        Leave your mobile number and the store team can contact you when{" "}
        <span className="font-medium text-ink">{laptopName}</span> is available
        in store.
      </p>

      <FormErrorBanner message={state.error} />

      <Input
        name="name"
        label="Full name"
        placeholder="e.g. Rohan Sharma"
        autoComplete="name"
        required
        disabled={isPending}
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={state.fieldErrors?.name}
      />

      <Input
        name="phone"
        type="tel"
        inputMode="tel"
        label="Mobile number"
        placeholder="10-digit number (e.g. 9876543210)"
        autoComplete="tel"
        required
        disabled={isPending}
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={state.fieldErrors?.phone}
      />

      <ConsentField
        checked={consent}
        onChange={setConsent}
        disabled={isPending}
        error={state.fieldErrors?.consent}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        loading={isPending}
        loadingText="Saving alert…"
      >
        Notify me
      </Button>
    </form>
  );
}
