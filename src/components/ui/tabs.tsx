'use client';

import { useRef } from 'react';
import { cn } from '@/lib/utils';

export interface TabItem {
  readonly key: string;
  readonly label: string;
  readonly badge?: string;
}

export interface TabsProps {
  items: readonly TabItem[];
  active: string;
  onChange: (key: string) => void;
  variant?: 'pill' | 'underline';
  className?: string;
  'aria-label'?: string;
}

/** Controlled tabs with roving focus and Arrow/Home/End keyboard support. */
export function Tabs({
  items,
  active,
  onChange,
  variant = 'pill',
  className,
  'aria-label': ariaLabel = 'Sections',
}: TabsProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(event: React.KeyboardEvent<HTMLElement>, index: number) {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % items.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = items.length - 1;
    onChange(items[next].key);
    refs.current[next]?.focus();
  }

  return (
    <div role="tablist" aria-label={ariaLabel} className={cn('flex flex-wrap items-center gap-2', className)}>
      {items.map((item, index) => {
        const selected = item.key === active;
        return (
          <button
            key={item.key}
            ref={(el) => { refs.current[index] = el; }}
            role="tab"
            type="button"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.key)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              'inline-flex items-center gap-2 text-sm font-semibold transition-colors',
              variant === 'pill'
                ? cn(
                    'rounded-pill border px-4 py-2',
                    selected
                      ? 'border-rose bg-rose text-sapphire'
                      : 'border-hairline bg-surface text-muted hover:text-slate',
                  )
                : cn(
                    'border-b-2 px-1 pb-2',
                    selected
                      ? 'border-rose text-slate'
                      : 'border-transparent text-muted hover:text-slate',
                  ),
            )}
          >
            {item.label}
            {item.badge && (
              <span className="tabular rounded-pill bg-sapphire/10 px-2 py-0.5 text-[10px] text-slate">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
