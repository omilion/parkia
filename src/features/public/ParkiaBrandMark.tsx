export function ParkiaBrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  const dim = size === "sm" ? 30 : 34;
  return (
    <a href="/" className="inline-flex items-center gap-2.5 focus:outline-none">
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="8" fill="#2B6CB0" />
        <path
          d="M11 27V9H19.5C23.09 9 25.5 11.18 25.5 14.5C25.5 17.82 23.09 20 19.5 20H15.5V27H11Z"
          fill="#FFFFFF"
        />
        <rect x="15.5" y="12.5" width="4.2" height="4" rx="1" fill="#2B6CB0" />
        <rect x="24" y="23" width="6" height="4" rx="1.5" fill="#F5C518" />
      </svg>
      <span className="text-2xl font-black tracking-tight text-[#111827]">Parkia</span>
    </a>
  );
}

