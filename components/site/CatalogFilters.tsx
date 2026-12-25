"use client";

import * as React from "react";
import { formatStorageGb, type CatalogFilterOptions } from "@/lib/catalog/helpers";
import {
  AVAILABILITY_LABELS,
  SCREEN_GROUP_LABELS,
  type AvailabilityFilter,
  type CatalogParams,
  type ScreenGroup,
} from "@/lib/catalog/params";

export type MultiFilterKey =
  | "brand"
  | "processor"
  | "ram"
  | "storage"
  | "storageType"
  | "screen"
  | "graphics"
  | "availability";

export interface CatalogFiltersProps {
  params: CatalogParams;
  options: CatalogFilterOptions;
  onToggle: (key: MultiFilterKey, value: string | number) => void;
  unavailable?: boolean;
}

function FilterGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="border-t border-line py-4 first:border-t-0 first:pt-0">
      <legend className="text-xs font-semibold tracking-wider text-ink uppercase">
        {title}
      </legend>
      <div className="mt-3 flex flex-col gap-1">{children}</div>
    </fieldset>
  );
}

function FilterCheckbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 rounded-[var(--radius-control)] px-1.5 py-1 text-sm text-ink transition-colors hover:bg-[#F3F2EE]">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 shrink-0 rounded border-line accent-[#0F5C4D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      />
      <span className="min-w-0 truncate">{label}</span>
    </label>
  );
}

export function CatalogFilters({
  params,
  options,
  onToggle,
  unavailable = false,
}: CatalogFiltersProps) {
  const hasAnyOptions =
    options.brands.length > 0 ||
    options.processors.length > 0 ||
    options.rams.length > 0 ||
    options.storages.length > 0 ||
    options.storageTypes.length > 0 ||
    options.screens.length > 0 ||
    options.graphics.length > 0 ||
    options.availabilities.length > 0;

  if (!hasAnyOptions) {
    return (
      <p className="text-sm text-muted">
        {unavailable
          ? "Filter options are unavailable right now."
          : "Filter options will appear here once laptops are published in the database."}
      </p>
    );
  }

  return (
    <div className="flex flex-col">
      {options.availabilities.length > 0 ? (
        <FilterGroup title="Availability">
          {options.availabilities.map((val: AvailabilityFilter) => (
            <FilterCheckbox
              key={val}
              label={AVAILABILITY_LABELS[val]}
              checked={params.availability.includes(val)}
              onChange={() => onToggle("availability", val)}
            />
          ))}
        </FilterGroup>
      ) : null}

      {options.brands.length > 0 ? (
        <FilterGroup title="Brand">
          {options.brands.map((brand) => (
            <FilterCheckbox
              key={brand}
              label={brand}
              checked={params.brand.includes(brand)}
              onChange={() => onToggle("brand", brand)}
            />
          ))}
        </FilterGroup>
      ) : null}

      {options.rams.length > 0 ? (
        <FilterGroup title="RAM">
          {options.rams.map((ram) => (
            <FilterCheckbox
              key={ram}
              label={`${ram} GB`}
              checked={params.ram.includes(ram)}
              onChange={() => onToggle("ram", ram)}
            />
          ))}
        </FilterGroup>
      ) : null}

      {options.storages.length > 0 ? (
        <FilterGroup title="Storage size">
          {options.storages.map((storage) => (
            <FilterCheckbox
              key={storage}
              label={formatStorageGb(storage)}
              checked={params.storage.includes(storage)}
              onChange={() => onToggle("storage", storage)}
            />
          ))}
        </FilterGroup>
      ) : null}

      {options.storageTypes.length > 0 ? (
        <FilterGroup title="Storage type">
          {options.storageTypes.map((storageType) => (
            <FilterCheckbox
              key={storageType}
              label={storageType}
              checked={params.storageType.includes(storageType)}
              onChange={() => onToggle("storageType", storageType)}
            />
          ))}
        </FilterGroup>
      ) : null}

      {options.screens.length > 0 ? (
        <FilterGroup title="Screen size">
          {options.screens.map((screen: ScreenGroup) => (
            <FilterCheckbox
              key={screen}
              label={SCREEN_GROUP_LABELS[screen]}
              checked={params.screen.includes(screen)}
              onChange={() => onToggle("screen", screen)}
            />
          ))}
        </FilterGroup>
      ) : null}

      {options.processors.length > 0 ? (
        <FilterGroup title="Processor">
          {options.processors.map((processor) => (
            <FilterCheckbox
              key={processor}
              label={processor}
              checked={params.processor.includes(processor)}
              onChange={() => onToggle("processor", processor)}
            />
          ))}
        </FilterGroup>
      ) : null}

      {options.graphics.length > 0 ? (
        <FilterGroup title="Graphics">
          {options.graphics.map((gpu) => (
            <FilterCheckbox
              key={gpu}
              label={gpu}
              checked={params.graphics.includes(gpu)}
              onChange={() => onToggle("graphics", gpu)}
            />
          ))}
        </FilterGroup>
      ) : null}
    </div>
  );
}
