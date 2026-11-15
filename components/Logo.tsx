/** The mark: a tick circled in pen. Uses currentColor so it follows the theme. */
export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M21 4.6C14.4 2.6 5.2 6 4.2 14.2 3.3 21.6 9 27.6 16.2 27.6c7 0 12-5.2 11.6-12-.3-5.3-3.8-9.4-9.4-10.6-2-.4-4 0-5.6.7"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M10.4 16.4l3.8 3.8 7.6-8.4" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
