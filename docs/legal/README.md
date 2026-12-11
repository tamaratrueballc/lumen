# Textos legales

Borradores de los **Términos de uso** (`terms.md`) y la **Política de privacidad** (`privacy.md`),
versión `2026-12-11`, en inglés (idioma base de la app). La fuente que usa la app está en
`packages/i18n/src/legal/*.en.json`; estos `.md` se generan con `pnpm legal:md`.

**Son borradores. Debe revisarlos un abogado antes de publicar la app.**

## Qué falta completar (marcado entre corchetes en el texto)

| Marcador                                       | Qué poner                                                                                        |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `[OPERATOR LEGAL NAME]`                        | Nombre legal del titular (empresa o autónoma)                                                    |
| `[TAX ID]`                                     | NIF / CIF                                                                                        |
| `[POSTAL ADDRESS]`                             | Dirección postal                                                                                 |
| `[CONTACT EMAIL]`, `[PRIVACY CONTACT EMAIL]`   | Correo de contacto y de privacidad (puede ser el mismo)                                          |
| `[CONFIRM REGION WHEN THE PROJECT IS CREATED]` | Región UE del proyecto de Supabase (p. ej. Fráncfort)                                            |
| `[BACKUP RETENTION…]`, `[LOG RETENTION…]`      | Días de conservación de copias de seguridad y registros                                          |
| Sección _Subscriptions_                        | Planes, precios, prueba, renovación, cancelación, desistimiento — antes de lanzar la suscripción |

## Decisiones incluidas

- **Consentimiento explícito aparte para datos religiosos** (RGPD art. 9.2.a): notas,
  subrayados y actividad de lectura pueden revelar creencias religiosas. Se pide al crear la
  cuenta, separado de los términos y sin marcar por defecto; se retira eliminando la cuenta.
  Sin cuenta no se guarda nada en el servidor.
- Edad mínima para cuenta: 14 años (edad de consentimiento digital en España) o con permiso
  de madre, padre o tutor.
- Autoridad de control: AEPD.
- Se registra en `private.user_consents` qué versión aceptó cada persona (`terms`,
  `privacy_policy`, `religious_data`). Al publicar una versión nueva: cambia `version` en el JSON
  y añade una migración que actualice `ops.app_configuration` → `legal.document_versions`
  (una prueba comprueba que coinciden).
- Los textos se pueden leer dentro de la app sin conexión: _My faith → Privacy_ y desde el
  formulario de registro.
