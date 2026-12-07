import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export function MobileDisclosure({ title, children, className = '' }: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return (
    <section className={className}>
      <button type="button" aria-expanded={expanded} aria-controls={id}
        onClick={() => setExpanded(value => !value)}
        className="lg:hidden w-full flex items-center justify-between gap-3 p-4 rounded-lg border border-blue-100 bg-blue-50 text-blue-900 text-sm font-semibold text-left">
        {title}
        <ChevronDown aria-hidden="true" className={'w-4 h-4 shrink-0 ' + (expanded ? 'rotate-180' : '')} />
      </button>
      <div id={id} className={expanded ? 'block' : 'hidden lg:block'}>{children}</div>
    </section>
  );
}
