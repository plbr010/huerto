"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS: Record<string, string> = {
  sun: "M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z",
  calendar: "M5 6h14v14H5zM5 10h14M9 4v4M15 4v4",
  search: "M11 5a6 6 0 1 0 0 12a6 6 0 0 0 0-12zM20 20l-4.5-4.5",
  move: "M13 4a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3zM8 21l3-6l3 2v4M11 15l1-5l4 2l2 3M12 10l-4 1l-1 3",
  more: "M5 12h.01M12 12h.01M19 12h.01",
};

export function NavLinks({ items }: { items: { href: string; label: string; icon: string }[] }) {
  const path = usePathname();
  return (
    <ul className="mx-auto grid max-w-3xl grid-cols-5">
      {items.map((it) => {
        const active = path === it.href || path.startsWith(`${it.href}/`) || (it.href === "/week" && path.startsWith("/swap")) || (it.href === "/explore" && path.startsWith("/recipe")) || (it.href === "/more" && /^\/(shopping|progress|guides|review|assistant|settings)/.test(path));
        return (
          <li key={it.href}>
            <Link
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? "text-brand" : "text-muted"}`}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={ICONS[it.icon]} />
              </svg>
              {it.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
