import { useEffect, useState } from 'react';
import { BottomSheet } from './BottomSheet';
import { Drawer } from './Drawer';

/**
 * Renders a full-height BottomSheet on mobile (<1024px) and a side Drawer on desktop (>=1024px).
 */
export function ResponsiveDetailSheet({ open, onClose, title, subtitle, children, footer }) {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (isDesktop) {
    return (
      <Drawer open={open} onClose={onClose} title={title} subtitle={subtitle} footer={footer}>
        {children}
      </Drawer>
    );
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      footer={footer}
      fullHeight
    >
      {children}
    </BottomSheet>
  );
}
