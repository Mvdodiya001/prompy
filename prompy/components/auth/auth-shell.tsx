export function AuthShell({
  eyebrow = "YOUR PROMPY SPACE",
  children,
}: {
  eyebrow?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="site-shell standard-page auth-page">
      <div className="auth-card">
        <span className="eyebrow">{eyebrow}</span>
        {children}
      </div>
    </main>
  );
}
