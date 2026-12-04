import type { T } from "@/lib/i18n";
import { tKey } from "@/lib/i18n";
import { Notice } from "./ui";

/** Shows ?err= (from a failed action) or a success message passed by the page. */
export function Flash({ t, err, ok }: { t: T; err?: string | string[]; ok?: string | null }) {
  const e = typeof err === "string" ? err : undefined;
  if (e && /^[a-z_]{2,40}$/.test(e))
    return (
      <div className="mb-4">
        <Notice tone="warn" role="alert">
          {tKey(t, `err.${e}`, t("common.error"))}
        </Notice>
      </div>
    );
  if (ok)
    return (
      <div className="mb-4">
        <Notice role="status">{ok}</Notice>
      </div>
    );
  return null;
}
