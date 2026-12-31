import { useEffect, useRef, useState, type ReactNode } from 'react';

type RevealVariant = 'fade-up' | 'fade-in' | 'scale';

interface ScrollRevealProps {
  children: ReactNode;
  variant?: RevealVariant;
  delayMs?: number;
  className?: string;
}

/**
 * Fast, lightweight IntersectionObserver reveal wrapper.
 * Triggers once immediately upon entering the viewport (with a short safety fallback so
 * no section can ever stay stuck invisible), unobserves cleanly, and respects prefers-reduced-motion.
 */
export function ScrollReveal({
  children,
  variant = 'fade-up',
  delayMs = 0,
  className = '',
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    let cancelled = false;
    const reveal = () => {
      if (!cancelled) setVisible(true);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          reveal();
          observer.disconnect();
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -8px 0px' },
    );

    observer.observe(node);

    // Safety fallback so rapid scrolling or small screens never leave blank white gaps
    const fallbackTimer = window.setTimeout(reveal, Math.min(1200, 900 + delayMs));

    return () => {
      cancelled = true;
      observer.disconnect();
      window.clearTimeout(fallbackTimer);
    };
  }, [visible, delayMs]);

  const hiddenClass =
    variant === 'scale'
      ? 'opacity-0 scale-[0.97] translate-y-2'
      : variant === 'fade-in'
        ? 'opacity-0'
        : 'opacity-0 translate-y-3';

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${Math.min(delayMs, 250)}ms` } : undefined}
      className={`transition-[opacity,transform] duration-300 ease-out will-change-[opacity,transform] ${
        visible ? 'opacity-100 scale-100 translate-y-0' : hiddenClass
      } ${className}`}
    >
      {children}
    </div>
  );
}

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  durationMs?: number;
}

/**
 * Smoothly counts from 0 up to `value` once when entering the viewport.
 */
export function AnimatedCounter({ value, suffix = '', durationMs = 700 }: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [displayValue, setDisplayValue] = useState<number>(() => {
    if (typeof window === 'undefined') return value;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? value : 0;
  });
  const animatedRef = useRef(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    if (prefersReduced || value <= 0) {
      setDisplayValue(value);
      return;
    }

    const node = ref.current;
    if (!node || !('IntersectionObserver' in window)) {
      setDisplayValue(value);
      return;
    }

    const startAnimation = () => {
      if (animatedRef.current) return;
      animatedRef.current = true;
      const startTime = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(Math.round(eased * value));
        if (progress < 1) {
          requestAnimationFrame(tick);
        }
      };
      requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          startAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(node);
    const fallbackTimer = window.setTimeout(startAnimation, 900);
    return () => {
      observer.disconnect();
      window.clearTimeout(fallbackTimer);
    };
  }, [value, durationMs]);

  return (
    <span ref={ref} className="tabular-nums">
      {displayValue}
      {suffix}
    </span>
  );
}
