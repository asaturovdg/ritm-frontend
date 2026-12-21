import { useEffect, useRef, useState } from 'react';

const BATCH_SIZE = 6;

export default function ProgressiveList({ items, renderItem }) {
  const [limit, setLimit] = useState(BATCH_SIZE);
  const markerRef = useRef(null);
  const visibleItems = typeof IntersectionObserver === 'function' ? items.slice(0, limit) : items;

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setLimit(previous => previous + BATCH_SIZE);
    }, {
      root: marker.closest('.profile-subtab-panel, .page-wrapper'),
      // Taller than a card, so a half-filled grid row is completed before it scrolls into view.
      rootMargin: '800px 0px',
    });
    observer.observe(marker);
    return () => observer.disconnect();
  }, [limit, items.length]);

  return <>
    {visibleItems.map(renderItem)}
    {visibleItems.length < items.length && <div ref={markerRef} aria-hidden="true" style={{ height: 1 }} />}
  </>;
}
