import React from 'react';

interface FooterHeadingProps {
    /** Tailwind gradient stops for the accent bar, e.g. `from-primary to-blue-500`. */
    accent: string;
    children: React.ReactNode;
}

/** Section title with a short coloured bar in front of it. */
const FooterHeading: React.FC<FooterHeadingProps> = ({ accent, children }) => (
    <h3 className="text-sm @3xl:text-[0.9375rem] font-semibold text-white mb-3 @xl:mb-4 flex items-center gap-2">
        <span className={`w-6 @xl:w-8 h-0.5 bg-gradient-to-r ${accent} rounded-full flex-shrink-0`} />
        {children}
    </h3>
);

export default FooterHeading;
