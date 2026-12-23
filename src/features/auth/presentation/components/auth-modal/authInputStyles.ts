/** The frosted text field, red-edged while it has an error. */
export const glassInputClasses = (hasError: boolean) => `
        block w-full px-4 py-4 landscape:py-2.5 text-base landscape:text-sm text-neutral-900
        bg-white/50 backdrop-blur-sm rounded-2xl
        border-2 transition-all duration-300
        ${hasError
            ? 'border-red-300 focus:border-red-400 focus:ring-4 focus:ring-red-100'
            : 'border-white/60 hover:border-white/80 focus:border-primary/50 focus:ring-4 focus:ring-primary/10'
        }
        focus:outline-none focus:bg-white/70
        placeholder:text-neutral-400
    `;
