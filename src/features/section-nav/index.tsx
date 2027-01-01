"use client";

import { HoverPrefetchLink } from "@/components/hover-prefetch-link";
import { CurrentUserAvatar } from "@/features/user-avatar";
import { useDevMode } from "@/hooks/use-dev-mode";
import clsx from "clsx";
import { usePathname } from "next/navigation";
import { SECTIONS } from "./sections";

/**
 * I am the row of links to the app's sections, fixed along the bottom of
 * the screen, marking the section the current page belongs to.
 */
export function SectionNav() {
  const pathname = usePathname() ?? "";
  const devMode = useDevMode();
  const sections = SECTIONS.filter((it) => devMode || !it.isDevOnly);

  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-separator bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className={clsx("grid grid-cols-4", devMode && "lg:grid-cols-5")}>
        {sections.map((section) => {
          const isCurrent = section.matches(pathname);
          return (
            <li
              key={section.id}
              className={section.isDevOnly ? "hidden lg:block" : undefined}
            >
              <HoverPrefetchLink
                href={section.href}
                aria-current={isCurrent ? "page" : undefined}
                className={clsx(
                  "flex h-(--section-nav-height) flex-col items-center justify-center gap-xxs text-xs transition-colors",
                  isCurrent
                    ? "text-accent"
                    : "text-muted hover:text-foreground",
                )}
              >
                <span aria-hidden className="flex h-7 items-center">
                  {section.icon ?? <CurrentUserAvatar size="sm" />}
                </span>
                <span>{section.label}</span>
              </HoverPrefetchLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
