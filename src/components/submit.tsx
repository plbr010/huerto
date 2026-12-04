"use client";
import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

/** Submit button that shows a pending state and prevents double submits. */
export function Submit({ children, className, pendingLabel, ...rest }: { children: ReactNode; className: string; pendingLabel?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={className} {...rest}>
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

/** Submit that asks for confirmation first (used for regenerate and destructive actions). */
export function ConfirmSubmit({ children, className, message }: { children: ReactNode; className: string; message: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
