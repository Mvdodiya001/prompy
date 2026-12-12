/** Placeholder shown while a listing loads. */
export function BrowseSkeleton() {
  return (
    <main className="site-shell standard-page" role="status" aria-label="Loading prompts">
      <span className="eyebrow">THE DISCOVERY INDEX</span>
      <p>Loading prompts…</p>
      <div className="prompt-grid browse-skeleton" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="prompt-card" />
        ))}
      </div>
    </main>
  );
}
