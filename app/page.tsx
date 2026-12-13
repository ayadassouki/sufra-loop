"use client";

import Link from "next/link";
import { EventInfo } from "@/components/EventInfo";
import { StatusBlock } from "@/components/StatusBlock";
import { useNight } from "@/lib/useNight";

const roles = [
  { href: "/guest", title: "Guest", line: "Say how many of you are coming" },
  { href: "/sponsor", title: "Sponsor", line: "Pledge plates for tonight or another night" },
  { href: "/organizer", title: "Organizer", line: "Track plates and share the sponsor link" },
];

export default function Home() {
  const { night, error } = useNight();
  return (
    <>
      <EventInfo night={night} />
      <StatusBlock night={night} />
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
