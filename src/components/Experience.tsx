'use client';

import dynamic from 'next/dynamic';

/** three와 Tone은 브라우저에서만 불러온다. */
export const Experience = dynamic(() => import('./App'), {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center text-sm text-dim">$ npm install</p>,
});
