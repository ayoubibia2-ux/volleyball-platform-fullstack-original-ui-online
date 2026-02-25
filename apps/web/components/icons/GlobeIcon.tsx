import React from 'react';

export const GlobeIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9h16.5m-16.5 6.75h16.5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.75c-1.32.75-2.67.636-4.01-.21-1.343-.846-2.61.12-3.266 1.428m14.532 0c-.656-1.308-1.923-2.274-3.266-1.428-1.34.846-2.69.96-4.01.21" />
  </svg>
);
