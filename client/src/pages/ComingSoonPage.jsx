import React, { useEffect, useState } from 'react';

export default function ComingSoonPage({ title }) {
  const [dotCount, setDotCount] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setDotCount((prev) => (prev + 1) % 4);
    }, 450);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="flex min-h-[65svh] w-full flex-col items-center justify-center px-4 text-center">
      <div className="space-y-3">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-app-text">
          {title}
        </h1>
        <p className="text-sm sm:text-base font-medium text-indigo-600 dark:text-indigo-400">
          Coming Soon
          <span
            aria-hidden="true"
            className="inline-block w-[1.8ch] text-left font-mono"
          >
            {'.'.repeat(dotCount)}
          </span>
        </p>
      </div>
    </section>
  );
}
