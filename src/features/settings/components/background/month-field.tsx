"use client";

import { useState } from "react";

import { Field } from "@/components/forms/field";
import { Select } from "@/components/ui/select";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Month and year as two plain selects, sent as one "2024-06" value. A native
// month input is missing from Safari, so this works the same everywhere.
export function MonthField({
  name,
  label,
  defaultValue,
  optional,
  disabled,
  error,
}: {
  name: string;
  label: string;
  defaultValue: string | null;
  optional?: boolean;
  disabled?: boolean;
  error?: string;
}) {
  const [year, setYear] = useState(defaultValue?.slice(0, 4) ?? "");
  const [month, setMonth] = useState(defaultValue?.slice(5, 7) ?? "");
  const now = new Date().getFullYear();
  const years = Array.from({ length: now - 1959 }, (_, index) => String(now - index));
  const value = year && month ? `${year}-${month}` : "";

  return (
    <Field id={`${name}-month`} label={label} optional={optional} error={error}>
      <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-2">
        <Select
          id={`${name}-month`}
          aria-label={`${label}, month`}
          value={month}
          disabled={disabled}
          onChange={(event) => setMonth(event.target.value)}
        >
          <option value="">Month</option>
          {months.map((label, index) => (
            <option key={label} value={String(index + 1).padStart(2, "0")}>
              {label}
            </option>
          ))}
        </Select>
        <Select
          aria-label={`${label}, year`}
          value={year}
          disabled={disabled}
          onChange={(event) => setYear(event.target.value)}
        >
          <option value="">Year</option>
          {years.map((year) => (
            <option key={year}>{year}</option>
          ))}
        </Select>
      </div>
      <input type="hidden" name={name} value={disabled ? "" : value} />
    </Field>
  );
}
