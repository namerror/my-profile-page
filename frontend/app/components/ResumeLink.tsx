export default function ResumeLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-100"
    >
      {children}
      <span className="sr-only"> (opens PDF in a new tab)</span>
    </a>
  );
}
