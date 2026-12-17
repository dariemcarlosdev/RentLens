const BENEFITS = [
  {
    title: "Ganancia mensual real",
    body: "Lo que de verdad ahorras cada mes, ya descontados todos los costos de entrada.",
  },
  {
    title: "Efectivo del día uno",
    body: "Cuánto necesitas el día de la mudanza y cuánto te devuelven con el reintegro.",
  },
  {
    title: "Punto de equilibrio",
    body: "En qué mes recuperas lo gastado en mudarte, o si nunca lo recuperarás.",
  },
];

type Props = {
  /** Saved baseline property name; null while the saved state is still loading. */
  baselineName: string | null;
};

export function AboutRentLens({ baselineName }: Props) {
  const property = baselineName ?? "tu propiedad actual";

  return (
    <aside
      aria-labelledby="about-rentlens"
      className="mb-8 overflow-hidden rounded-lg border border-line-strong border-t-2 border-t-brass bg-surface"
    >
      <div className="grid gap-8 px-5 py-7 sm:px-8 sm:py-9 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <div>
          <h2
            id="about-rentlens"
            className="font-display text-2xl font-bold tracking-tight text-fg text-balance sm:text-3xl"
          >
            ¿Qué es RentLens?
          </h2>
          <p className="mt-3 max-w-prose text-lg font-medium leading-snug text-fg text-pretty">
            La calculadora que te dice, con números honestos, si mudarte de{" "}
            <span className="break-words underline decoration-brass decoration-2 underline-offset-4">
              {property}
            </span>{" "}
            realmente te conviene.
          </p>
          <p className="mt-4 max-w-prose text-base leading-relaxed text-muted text-pretty">
            Renovar casi siempre parece más barato, hasta que sumas el doble
            pago del traslape, los depósitos, las cuotas y la mudanza misma.
            RentLens junta todo en una sola cuenta para que compares
            {baselineName ? ` ${baselineName}` : " tu renta actual"} contra
            cualquier complejo o condominio de Kendall / West Kendall, FL, sin
            sorpresas.
          </p>
        </div>

        <dl className="divide-y divide-line self-center">
          {BENEFITS.map((benefit) => (
            <div key={benefit.title} className="py-4 first:pt-0 last:pb-0">
              <dt className="text-base font-semibold text-fg">{benefit.title}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-muted">
                {benefit.body}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="border-t border-line bg-surface-2 px-5 py-3 text-sm text-muted sm:px-8">
        Sin cuentas ni registros. Tus escenarios se guardan solos y los
        comparas en la gráfica.
      </p>
    </aside>
  );
}
