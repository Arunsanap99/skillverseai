/**
 * SkillVerse AI — Reusable Loading State Component
 *
 * Provides accessible, lightweight loading indicators and skeletons
 * for asynchronous data fetching and route chunk loading.
 */

import React from 'react';
import { GlobalLoader } from './GlobalLoader';

export const LoadingState = ({
  message = 'Loading...',
  description,
  fullPage = false,
  variant,
  className,
}) => {
  return (
    <GlobalLoader
      variant={variant || (fullPage ? 'page' : 'section')}
      fullPage={fullPage}
      message={description || message}
      showMessage={Boolean(description)}
      delayMs={fullPage ? 80 : 0}
      className={className}
    />
  );
};

export default LoadingState;
