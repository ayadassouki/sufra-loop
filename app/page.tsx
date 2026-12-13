"use client";

import Link from "next/link";
import { EventInfo } from "@/components/EventInfo";
import { StatusBlock } from "@/components/StatusBlock";
import { useTonight } from "@/lib/useTonight";

const roles = [
  { href: "/organizer", title: "Organizer", line: "Track plates and share the sponsor link" },
  { href: "/sponsor", title: "Sponsor", line: "Pledge plates for tonight's iftar" },
  { href: "/guest", title: "Guest", line: "Check in for tonight's iftar" },
];

export default function Home() {
  const { tonight, error } = useTonight();
  return (
    <>
      <EventInfo tonight={tonight} />
      <StatusBlock tonight={tonight} />
      {error && <p className="error-text">{error}</p>}
      <hr className="divider" style={{ margin: "28px 0 20px" }} />
      <h2 className="label">Choose your role</h2>
      <nav aria-label="Roles" className="role-list">
        {roles.map((r) => (
          <Link key={r.href} href={r.href} className="role-card">
            <span className="role-title">{r.title}</span>
            <span className="soft small">{r.line}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
