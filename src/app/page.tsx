import { CalculatorApp } from '@/components/CalculatorApp';

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+7rem)] sm:px-6">
      <header className="mb-8 flex items-baseline justify-between gap-4 border-b border-line pb-4">
        <h1 className="font-display text-2xl font-semibold tracking-tight">RentLens</h1>
        <p className="text-sm text-muted">Simulador de mudanza · Kendall, FL</p>
      </header>
      <CalculatorApp />
    </main>
  );
}
