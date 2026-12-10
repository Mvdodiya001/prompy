export function DemoLabel({
  children = "Sample content",
}: {
  children?: React.ReactNode;
}) {
  return <span className="demo-label">{children}</span>;
}
