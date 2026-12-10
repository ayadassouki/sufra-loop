"use client";

import { EventInfo } from "@/components/EventInfo";
import { StatusBlock } from "@/components/StatusBlock";
import { useTonight } from "@/lib/useTonight";

// Placeholder: the guest check-in is the next feature.
export default function GuestPage() {
  const { tonight, error } = useTonight();
  return (
    <>
      <EventInfo tonight={tonight} />
      <StatusBlock tonight={tonight} />
      {error && <p className="error-text">{error}</p>}
      <hr className="divider" style={{ margin: "24px 0 18px" }} />
      <p className="soft">Guest check-in is coming next.</p>
    </>
  );
}
