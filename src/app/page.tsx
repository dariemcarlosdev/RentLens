import { CalculatorApp } from "@/features/shell/CalculatorApp";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+7rem)] sm:px-6">
      <CalculatorApp />
    </main>
  );
}
