import React from 'react';
import { descriptionParagraphs } from '../../../../domain/agencyStats';

/** The agency's description as paragraphs, the first one opened with a drop cap. */
const AgencyDescription: React.FC<{ description: string }> = ({ description }) => (
  <div className="relative mb-8">
    <div className="absolute -left-2 top-0 w-1 h-full rounded-full bg-gradient-to-b from-primary via-primary/40 to-transparent" />
    <div className="pl-5 space-y-4">
      <svg className="w-8 h-8 text-primary/20 -mb-2" fill="currentColor" viewBox="0 0 24 24">
        <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10H14.017zM0 21v-7.391c0-5.704 3.731-9.57 8.983-10.609L9.978 5.151c-2.432.917-3.995 3.638-3.995 5.849h4v10H0z" />
      </svg>
      {descriptionParagraphs(description).map((paragraph, idx) => (
        <p
          key={idx}
          className={`leading-relaxed ${
            idx === 0
              ? 'text-slate-700 text-base font-medium first-letter:text-3xl first-letter:font-bold first-letter:text-primary first-letter:float-left first-letter:mr-1.5 first-letter:mt-0.5 first-letter:leading-none'
              : 'text-slate-600 text-sm'
          }`}
        >
          {paragraph}
        </p>
      ))}
    </div>
  </div>
);

export default AgencyDescription;
