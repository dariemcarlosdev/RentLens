import { CalculatorApp } from '@/components/CalculatorApp';

const ABOUT_TEXT =
  'RentLens (Simulador de Mudanza) es una calculadora financiera pensada para el celular que te ayuda a decidir si te conviene renovar tu contrato en Palmetto Place o mudarte a un nuevo complejo de apartamentos o condominio en Kendall / West Kendall, FL. Compara la renta mensual real, el efectivo que necesitas el día de la mudanza, los costos no reembolsables, el doble pago de febrero y cuántos meses tardas en recuperar lo gastado, para que veas con números claros si la mudanza realmente compensa.';

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+7rem)] sm:px-6">
      <header className="mb-8 flex items-baseline justify-between gap-4 border-b border-line pb-4">
        <h1 className="font-display text-2xl font-semibold tracking-tight">RentLens</h1>
        <p className="text-sm text-muted">Simulador de mudanza · Kendall, FL</p>
      </header>
      <section className="mb-8">
        <label htmlFor="about-rentlens" className="mb-2 block text-sm font-medium text-muted">
          ¿Qué es RentLens?
        </label>
        <textarea
          id="about-rentlens"
          readOnly
          rows={5}
          defaultValue={ABOUT_TEXT}
          className="w-full resize-none rounded-xl border border-line bg-white p-4 text-base leading-relaxed text-ink"
        />
      </section>
      <CalculatorApp />
    </main>
  );
}
