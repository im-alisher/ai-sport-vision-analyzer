export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={
        'flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 shadow-md shadow-indigo-500/30 ' +
        (className ?? '')
      }
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
        <path d="M7 4.8v14.4L19 12 7 4.8z" fill="white" />
      </svg>
    </span>
  );
}
