import React from "react";
import { BoldTemplate } from "./BoldTemplate";
import { CleanTemplate } from "./CleanTemplate";
import { CompactTemplate } from "./CompactTemplate";
import { ExecutiveTemplate } from "./ExecutiveTemplate";
import { TemplatePreviewOptions, computeSampleTotals } from "./types";

interface TemplateRendererProps {
  options: TemplatePreviewOptions;
  className?: string;
}

export function TemplateRenderer({
  options,
  className = "",
}: TemplateRendererProps) {
  const totals = computeSampleTotals(options.docType, options.showVat);

  const content = (() => {
    switch (options.template) {
      case "compact":
        return <CompactTemplate options={options} totals={totals} />;
      case "executive":
        return <ExecutiveTemplate options={options} totals={totals} />;
      case "bold":
        return <BoldTemplate options={options} totals={totals} />;
      case "clean":
      default:
        return <CleanTemplate options={options} totals={totals} />;
    }
  })();

  return (
    <div
      className={`aspect-[210/297] w-full overflow-hidden rounded-md border border-slate-200 bg-white text-slate-900 shadow-xs ${className}`}
    >
      {content}
    </div>
  );
}
