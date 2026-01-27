
import { ReactNode } from 'react';

export default function HerramientasIALayout({ children }: { children: ReactNode }) {
  return (
    <div className="h-full">
      <main className="overflow-y-auto p-8">
        {children}
      </main>
    </div>
  );
}
