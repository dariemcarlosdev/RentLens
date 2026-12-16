import { CalculatorApp } from "@/components/CalculatorApp";

const ABOUT_TEXT =
  "RentLens (Simulador de Mudanza) es una calculadora financiera pensada para el celular que te ayuda a decidir si te conviene renovar tu contrato en Palmetto Place o mudarte a un nuevo complejo de apartamentos o condominio en Kendall / West Kendall, FL. Compara la renta mensual real, el efectivo que necesitas el día de la mudanza, los costos no reembolsables, el doble pago de febrero y cuántos meses tardas en recuperar lo gastado, para que veas con números claros si la mudanza realmente compensa.";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+7rem)] sm:px-6">
      <CalculatorApp>
        <aside
          aria-labelledby="about-rentlens"
          className="mb-8 rounded-md border border-line-strong border-t-2 border-t-brass bg-surface px-4 py-3"
        >
          <p
            id="about-rentlens"
            className="mb-1 flex items-center gap-2 text-sm font-semibold text-note"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              width="16"
              height="16"
              fill="currentColor"
            >
              <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
            </svg>
            ¿Qué es RentLens?
          </p>
          <p className="text-base leading-relaxed text-fg">{ABOUT_TEXT}</p>
        </aside>
      </CalculatorApp>
    </main>
  );
}
