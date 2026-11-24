/**
 * SkillVerse AI — useDebounce Custom Hook
 *
 * Debounces dynamic state values (search inputs, auto-save triggers)
 * to avoid excessive re-renders and unnecessary network requests.
 */

import { useState, useEffect } from 'react';

export const useDebounce = (value, delay = 350) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

export default useDebounce;
