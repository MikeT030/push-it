/** Kettlebell outline matching the Lucide icons used in the header menu. */
const KettlebellIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2" />
    <path d="M8 9h8c2.8 0 5 2.6 5 6 0 3.3-4 6-9 6s-9-2.7-9-6c0-3.4 2.2-6 5-6Z" />
  </svg>
);

export default KettlebellIcon;
