import type { ReactNode } from "react";
import { label as labelCls } from "./ui";

/** Accessible group of checkboxes (or radios) styled as toggle chips. */
export function CheckGroup({ name, legend, help, options, selected, type = "checkbox" }: { name: string; legend: string; help?: ReactNode; options: { value: string; label: string }[]; selected: string[]; type?: "checkbox" | "radio" }) {
  return (
    <fieldset>
      <legend className={labelCls}>{legend}</legend>
      {help && <p className="text-sm text-muted">{help}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-card px-3 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent">
            <input type={type} name={name} value={o.value} defaultChecked={selected.includes(o.value)} className="size-4 accent-[var(--brand)]" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
