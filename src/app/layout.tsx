import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/jetbrains-mono';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : 'http://localhost:3000'),
  title: '소원 트리 · npm run christmas',
  description: '코드로 만든 크리스마스 트리에 소원을 커밋하세요.',
  openGraph: {
    title: '소원 트리 · npm run christmas',
    description: '코드로 만든 크리스마스 트리에 소원을 커밋하세요.',
    locale: 'ko_KR',
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#070B18', viewportFit: 'cover' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
