import { Experience } from '@/components/Experience';

export default function Page() {
  return (
    <main className="fixed inset-0">
      <h1 className="sr-only">소원 트리</h1>
      <Experience />
      <noscript>
        <p className="p-6">트리를 보려면 자바스크립트를 켜 주세요.</p>
      </noscript>
    </main>
  );
}
