import { useEffect, useRef } from 'react';
import { Snowflake } from 'lucide-react';

let snowObserver;

export default function WinterCardMark() {
  const markRef = useRef(null);

  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return;
    const mark = markRef.current;
    snowObserver ??= new IntersectionObserver(entries => {
      entries.forEach(({ target, intersectionRatio }) => {
        target.toggleAttribute('data-snow-visible', intersectionRatio >= 0.01);
      });
    }, { threshold: 0.01 });
    snowObserver.observe(mark);
    return () => snowObserver.unobserve(mark);
  }, []);

  return <span ref={markRef} className="winter-card-mark" aria-hidden="true">
    <Snowflake size={18} strokeWidth={1.6} focusable="false" />
    <Snowflake size={11} strokeWidth={1.6} focusable="false" />
  </span>;
}
