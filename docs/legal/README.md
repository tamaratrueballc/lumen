# Textos legales

Borradores de los **Términos de uso** (`terms.md`) y la **Política de privacidad** (`privacy.md`),
versiones `2026-12-11` (términos) y `2026-12-19` (privacidad), en inglés (idioma base de la app). La fuente que usa la app está en
`packages/i18n/src/legal/*.en.json`; estos `.md` se generan con `pnpm legal:md`.

**Son borradores. Debe revisarlos un abogado antes de publicar la app.**

## Qué falta completar (marcado entre corchetes en el texto)

| Marcador                                     | Qué poner                                                                                        |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `[OPERATOR LEGAL NAME]`                      | Nombre legal del titular (empresa o autónoma)                                                    |
| `[TAX ID]`                                   | NIF / CIF                                                                                        |
| `[POSTAL ADDRESS]`                           | Dirección postal                                                                                 |
| `[CONTACT EMAIL]`, `[PRIVACY CONTACT EMAIL]` | Correo de contacto y de privacidad (puede ser el mismo)                                          |
| `[BACKUP RETENTION…]`, `[LOG RETENTION…]`    | Días de conservación de copias de seguridad y registros                                          |
| Sección _Subscriptions_                      | Planes, precios, prueba, renovación, cancelación, desistimiento — antes de lanzar la suscripción |

## Cambios de la privacidad 2026-12-19 (D-31)

Diario, acceso a LUMEN Plus, invitaciones (correo y nombre opcional de la persona invitada,
interés legítimo), Cloudflare como encargado (canciones), región de Supabase (París) y la
explicación de que algunos borradores se redactan con ayuda de IA y siempre los revisa una
persona. **Al invitar a alguien, conviene decírselo** (el texto le da a la persona invitada
derecho a pedir que se quite la invitación).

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
