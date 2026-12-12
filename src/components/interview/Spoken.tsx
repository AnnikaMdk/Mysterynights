/** Words being said. The full text holds the space, so nothing jumps. */
export default function Spoken({
  full,
  shown,
  done,
  className,
}: { full: string; shown: string; done: boolean; className: string }) {
  return (
    <p className={`relative text-[17px] leading-7 ${className}`}>
      <span aria-hidden className="invisible whitespace-pre-wrap">
        &ldquo;{full}&rdquo;
      </span>
      <span aria-hidden className="absolute inset-0 whitespace-pre-wrap">
        &ldquo;{shown}
        {done && <>&rdquo;</>}
      </span>
      <span className="sr-only">&ldquo;{full}&rdquo;</span>
    </p>
  );
}
