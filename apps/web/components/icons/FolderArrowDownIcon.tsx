import React from 'react';

export const FolderArrowDownIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25L12 21m0 0l-3.75-3.75M12 21V12m-9.75-1.5c0-1.242 1.008-2.25 2.25-2.25h2.625c.621 0 1.122-.504 1.122-1.125V5.625c0-1.242 1.008-2.25 2.25-2.25h5.625c1.242 0 2.25 1.008 2.25 2.25v13.5c0 1.242-1.008 2.25-2.25 2.25h-6.75a2.25 2.25 0 01-2.25-2.25V15M3 15h3.75" />
    </svg>
);
