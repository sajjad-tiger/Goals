import React from 'react';
import { DEVELOPER_NAME, DEVELOPER_URL } from '../types';

interface DeveloperCreditProps {
  className?: string;
  onOfflineClick?: () => void;
  prefix?: string;
}

export const DeveloperCredit: React.FC<DeveloperCreditProps> = ({
  className = '',
  onOfflineClick,
  prefix = 'Developed by ',
}) => {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      e.preventDefault();
      onOfflineClick?.();
    }
  };

  return (
    <span className={className}>
      {prefix}
      <a
        href={DEVELOPER_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className="underline decoration-current/40 hover:decoration-current underline-offset-2 font-medium transition-colors"
      >
        {DEVELOPER_NAME}
      </a>
    </span>
  );
};
