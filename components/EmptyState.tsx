/** A quiet plate-and-crescent drawing with one line about what happens next. */
export function EmptyState({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="empty-state">
      <svg viewBox="0 0 72 72" width="72" height="72" aria-hidden="true">
        <circle cx="36" cy="36" r="33" fill="none" stroke="var(--color-text)" strokeWidth="1.5" />
        <circle cx="36" cy="36" r="24" fill="none" stroke="var(--color-line)" strokeWidth="1.5" />
        <path d="M41 23a14 14 0 1 0 0 26 11.5 11.5 0 1 1 0-26z" fill="var(--color-badge)" />
      </svg>
      <p className="empty-title">{title}</p>
      <p className="soft">{children}</p>
    </div>
  );
}
