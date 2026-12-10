"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const roleLabels: Record<string, string> = {
  "/organizer": "Organizer",
  "/sponsor": "Sponsor",
  "/guest": "Guest",
};

/** Header: the س badge + "Sufra Loop" (links home) and the current role on the right. */
export function SiteHeader() {
  const role = roleLabels[usePathname() ?? ""];
  return (
    <header className="site-header">
      <Link href="/" className="logo" aria-label="Sufra Loop home">
        <span className="logo-badge" aria-hidden="true">
          س
        </span>
        <span className="logo-text">Sufra Loop</span>
      </Link>
      {role && <span className="role-label">{role}</span>}
    </header>
  );
}
