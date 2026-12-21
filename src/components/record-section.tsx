"use client";
import { useId } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { RecordBlock } from "@/lib/record-form";

export function RecordSection({
  step, title, summary, active, complete = false, disabled, onOpen, children,
}: {
  step: RecordBlock;
  title: string;
  summary: string;
  active: boolean;
  complete?: boolean;
  disabled: boolean;
  onOpen: () => void;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <section className={"record-section" + (active ? " is-open" : "")}>
      <h3 className="record-section-heading">
        <button
          id={id + "-heading"}
          type="button"
          aria-expanded={active}
          aria-controls={id + "-panel"}
          disabled={disabled}
          onClick={onOpen}
        >
          <span className={"record-step-number" + (complete ? " is-complete" : "")}>
            {complete && !active ? <Check size={16} aria-hidden="true" /> : step}
          </span>
          <span className="record-section-label">
            <strong>{title}</strong>
            {!active && <span>{summary}</span>}
          </span>
          <ChevronDown size={18} className="record-section-chevron" aria-hidden="true" />
        </button>
      </h3>
      <div
        id={id + "-panel"}
        role="region"
        aria-labelledby={id + "-heading"}
        data-record-panel={step}
        className="record-section-panel"
        hidden={!active}
      >
        {children}
      </div>
    </section>
  );
}
