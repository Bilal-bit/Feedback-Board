import { cn } from "@/lib/utils";

/**
 * Brand mark: a stylized brain rendered from circuit nodes + traces, nodding
 * to the "thinking / ideas" theme of a feedback product. Single-color so it
 * sits cleanly on the pure-white theme; inherits `currentColor`.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={cn("h-7 w-7 text-primary", className)}
      aria-hidden="true"
    >
      {/* brain outline */}
      <path
        d="M16 5c-3 0-5 1.7-5.4 4C8.4 9.5 7 11.2 7 13.3c0 1 .3 1.9.9 2.6-.6.7-.9 1.6-.9 2.6 0 2.2 1.7 4 4 4.2.6 1.8 2.5 3 4.9 3s4.3-1.2 5-3c2.2-.2 3.9-2 3.9-4.2 0-1-.3-1.9-.9-2.6.6-.7.9-1.6.9-2.6 0-2.1-1.4-3.8-3.5-4.3C21 6.7 19 5 16 5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* central spine */}
      <path
        d="M16 6.5v19"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.35"
      />
      {/* circuit traces */}
      <path
        d="M16 11h-3M16 15h4M16 20h-3"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* nodes */}
      <circle cx="13" cy="11" r="1.4" fill="currentColor" />
      <circle cx="20" cy="15" r="1.4" fill="currentColor" />
      <circle cx="13" cy="20" r="1.4" fill="currentColor" />
    </svg>
  );
}
