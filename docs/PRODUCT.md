# Producto

**LUMEN** es una app cristiana de suscripción para iOS y Android que ayuda a leer la Biblia,
entenderla con explicaciones escritas por personas, orar con devocionales y adorar con música
basada en los Salmos. Tono premium, cálido, contemplativo y editorial. Público amplio, con
especial atención a personas de 50+ años.

## Principios

- **Sin IA en la app**: el contenido explicativo se carga como texto ya escrito y comprobado contra la Biblia (D-40); la app no genera nada.
- **Fidelidad**: el texto bíblico se muestra tal como lo publica su fuente, con su nombre y licencia.
- **Privacidad**: datos mínimos, diario privado, sin analítica con texto del usuario,
  exportación y eliminación de cuenta (RGPD).
- **Accesibilidad**: texto grande y ajustable, contraste AA, lectores de pantalla, menos movimiento.
- **Inglés primero**, español después.

## Pestañas

| Pestaña  | Propósito                                         | Estado en Fase 1                                                                                          |
| -------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Today    | versículo y devocional del día, continuar lectura | versículo de ejemplo + devocional del día (Fase 3; contenido DEMO)                                        |
| Bible    | lector, búsqueda, favoritos                       | lector, búsqueda, subrayados y favoritos (Fase 2; texto en la app)                                        |
| Study    | explicaciones, introducciones a libros            | temas, introducciones, explicaciones y devocionales (Fase 3; DEMO)                                        |
| Listen   | música de adoración de los Salmos                 | lista, reproductor, mini‑reproductor; canciones subidas desde el panel y enlazadas a pasajes (D-27, D-28) |
| My faith | diario, notas, cuenta, ajustes, privacidad        | diario, notas, favoritos, cuenta, ajustes y privacidad (D-26)                                             |

## LUMEN Plus (D-30)

Gratis siempre: la Biblia, búsqueda, subrayados, favoritos, notas, diario, introducciones a los
libros y el devocional del día. Con LUMEN Plus (7 días de prueba): todas las canciones (salvo
las muestras gratis), todas las explicaciones y los devocionales anteriores. La propietaria
puede invitar a personas concretas desde el panel.

## Traducciones

BSB (por defecto), WEB (opcional, con deuterocanónicos), KJV (opcional, no disponible con
cuenta del Reino Unido). Ver `LICENSES.md`.

## Cuentas

Uso completo sin cuenta. Cuenta por email (confirmación obligatoria) para sincronizar ajustes y,
en fases siguientes, notas, subrayados, favoritos y progreso. Apple y Google preparados, desactivados.

## Fases

Solo se recoge lo que menciona el encargo de la Fase 1; el plan completo es el aprobado en la Fase 0.

1. **Fundamentos** (esta) — monorepo, app con navegación y onboarding, diseño, i18n, BD + RLS,
   auth por email, importador bíblico, reglas de país, documentación.
2. Lector bíblico completo, búsqueda, favoritos.

- Más adelante — estudio, devocionales, diario, audio (Fase 4: R2 + CDN, HLS, URLs firmadas),
  suscripción (RevenueCat), español, web (Next.js).
