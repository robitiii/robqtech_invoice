import React from "react";
import { BoldTemplate } from "./BoldTemplate";
import { CleanTemplate } from "./CleanTemplate";
import { CompactTemplate } from "./CompactTemplate";
import { ExecutiveTemplate } from "./ExecutiveTemplate";
import {
  TemplateDocumentModel,
  TemplatePreviewOptions,
  computeSampleTotals,
} from "./types";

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
        return <CompactTemplate options={options} totals={totals} mode="card" />;
      case "executive":
        return <ExecutiveTemplate options={options} totals={totals} mode="card" />;
      case "bold":
        return <BoldTemplate options={options} totals={totals} mode="card" />;
      case "clean":
      default:
        return <CleanTemplate options={options} totals={totals} mode="card" />;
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

export function LiveTemplateRenderer({
  model,
}: {
  model: TemplateDocumentModel;
}) {
  switch (model.template) {
    case "compact":
      return <CompactTemplate model={model} mode="a4" />;
    case "executive":
      return <ExecutiveTemplate model={model} mode="a4" />;
    case "bold":
      return <BoldTemplate model={model} mode="a4" />;
    case "clean":
    default:
      return <CleanTemplate model={model} mode="a4" />;
  }
}
