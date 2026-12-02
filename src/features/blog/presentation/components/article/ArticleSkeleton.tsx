import React from 'react';

/** Placeholder shaped like the article page while it loads. */
const ArticleSkeleton: React.FC = () => (
  <div className="min-h-screen bg-white animate-pulse">
    <div className="w-full aspect-[1200/628] bg-neutral-200" />
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
      <div className="h-4 w-24 bg-neutral-200 rounded-full" />
      <div className="h-10 w-3/4 bg-neutral-200 rounded-xl" />
      <div className="h-10 w-1/2 bg-neutral-200 rounded-xl" />
      <div className="h-5 w-full bg-neutral-200 rounded-lg" />
      <div className="h-5 w-5/6 bg-neutral-200 rounded-lg" />
      <div className="h-px bg-neutral-200 my-6" />
      {[...Array(6)].map((_, i) => (
        <div key={i} className="h-4 bg-neutral-200 rounded-lg" style={{ width: `${70 + Math.random() * 30}%` }} />
      ))}
    </div>
  </div>
);

export default ArticleSkeleton;
