/** Phone-icon "Lead Science" | divider | ZAPPIAN wordmark. Inline SVG/text, no remote assets. */
export function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M5 3c1 0 2 1 2 2.5S6 8 6 10s3 5 6 5.5 3 1.500 4.500 2.500S19 21 17.500 21C10 21 3 14 3 5.500 3 4 4 3 5 3Z" stroke="currentColor" strokeWidth="1.800" strokeLinejoin="round" />
          <circle cx="19" cy="19" r="2.200" className="fill-primary" />
        </svg>
        <span className="font-semibold">Lead Science</span>
      </div>
      <span className="h-5 w-px bg-border" aria-hidden />
      <span className="flex items-baseline text-[22px] font-extrabold italic leading-none tracking-tight text-brand-blue" aria-label="Zappian">
        ZAPPI
        <svg width="18" height="20" viewBox="0 0 18 20" aria-hidden className="mx-px self-center">
          <path d="M1 19 9 1l3 7 5 11-8-4-8 4Z" className="fill-brand-orange" />
        </svg>
        N
      </span>
    </div>
  )
}
