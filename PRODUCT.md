# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Una persona o familia en Kendall / West Kendall, FL que decide si renovar su apartamento en Palmetto Place o mudarse a otro complejo o condominio. Usa el celular y el escritorio, sin cuentas ni multiusuario. Trabajo: comparar ofertas reales y saber si mudarse compensa.

## Product Purpose
Calculadora de decisión financiera. Responde: ¿compensa mudarse?, ¿cuánto gano de verdad por mes?, ¿en qué mes recupero el costo de mudarme? Éxito: una decisión clara con números honestos (incluye doble renta de febrero, depósitos y fees).

## Positioning
Compara contra el costo real de renovar en Palmetto ($2,096.61/mes todo incluido, reintegro de $1,700) y modela la superposición de febrero 2027; no es un comparador genérico de rentas.

## Operating Context
Escenarios guardados en Neon vía API; estado actual con debounce de 300 ms. Fechas de entrada entre 2027-02-01 y 2027-03-01. Plazos permitidos: 12, 13, 14, 16 meses.

## Capabilities and Constraints
Todo el texto de interfaz en español. Moneda en USD sin decimales. Next.js + TypeScript + Tailwind, Chart.js para la gráfica acumulada. Inputs de 16px en móvil. JSON import/export eliminado (los datos persisten en Neon). Sin autenticación (una fila de estado global).

## Brand Commitments
Nombre: RentLens. Se reemplaza la identidad visual anterior (tema oscuro, Geist, logo índigo); solo se conserva el nombre.

## Evidence on Hand
Reglas financieras y constantes en CLAUDE.md. Tres escenarios por defecto (Cortland #0321, Ideal $1,650, Límite $1,715). Sin testimonios ni métricas de uso.

## Product Principles
1. El veredicto y el número neto mensual mandan; todo lo demás los explica.
2. Honestidad financiera: mostrar costos hundidos y equilibrio, no solo el ahorro.
3. Operar con una mano en el celular: pocos toques, controles grandes.
4. Calma sobre espectáculo: es una decisión de dinero personal.

## Accessibility & Inclusion
Contraste AA mínimo, foco visible, prefers-reduced-motion respetado, el veredicto no depende solo del color.
