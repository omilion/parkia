# Certificación SII asistida (guía del equipo de Parkia)

Para la mayoría de los clientes, la parte difícil del SII no es Parkia: es conseguir el certificado, inscribirse como emisor y pasar la certificación. Por eso Parkia ofrece hacerla por el cliente. **Es un servicio humano, no un robot:** el equipo entra al portal del SII con el certificado del cliente y usa el asistente de Parkia dentro de su empresa.

## Reparto del trabajo

| Paso | Quién | Dónde |
|---|---|---|
| 1. Conseguir el certificado digital y cargarlo | Cliente | Asistente SII, paso 2 (con la guía "¿Cómo consigo mi certificado digital?") |
| 2. Aceptar la autorización (mandato) y pedir la certificación | Cliente | Tarjeta "¿Prefieres que Parkia haga la certificación por ti?" |
| 3. Certificación en Maullín: folios de prueba, set de pruebas | Equipo Parkia | Portal del SII + asistente del cliente (modo soporte) |
| 4. Revisión de boletas de prueba | Cliente, guiado | Su operación en Parkia |
| 5. Folios de producción y paso a Palena | Equipo Parkia | Portal del SII + paso 6 del asistente |

Los trámites que el SII exige firmar al **representante legal** los hace el cliente; el equipo le indica cuándo (mensaje en su asistente).

## Cómo se ve en Parkia

- **Cliente:** en Configuración > Facturación SII ve la guía del certificado, la tarjeta para pedir la certificación y, una vez pedida, el estado y los mensajes del equipo. Puede cancelarla en cualquier momento: eso revoca la autorización.
- **Equipo (administrador de plataforma):** en `/plataforma`, sección "Certificaciones SII asistidas":
  - **Actualizar:** mover el estado y escribir un *mensaje para la empresa* (lo ve en su asistente) y una *nota interna* (solo Parkia).
  - **Certificado:** descarga el `.pfx` y muestra su clave una vez. Exige un motivo.
  - **Entrar como soporte:** abre la empresa del cliente (suplantación auditada) para usar su asistente del SII.
- Al recibir una solicitud, los correos de `PARKIA_PLATFORM_ADMINS` reciben un aviso.

### Estados

`Solicitud recibida` → `Parkia está certificando en el SII` ⇄ `Necesitamos algo de tu parte` → `Lista para pasar a producción` → `En producción`. Desde cualquier estado abierto: `Cancelada`. "En producción" solo se acepta si el asistente de la empresa efectivamente está en producción (paso 6).

## Procedimiento del equipo

1. **Revisar la solicitud** en `/plataforma`: contacto, certificado (vigencia), avance del asistente. Pasar a *Parkia está certificando* con un mensaje ("Ya empezamos; te contactaremos al …").
2. **Datos del emisor** (paso 1 del asistente, entrando como soporte): RUT, razón social, giro, actividad económica, dirección y unidad del SII, tal como figuran en el SII.
3. **Descargar el certificado** con motivo ("Ingresar a Maullín para …"). Importarlo en un **perfil de navegador dedicado** a ese cliente.
4. **En el portal del SII** (ambiente de certificación, `maullin.sii.cl`): verificar que la empresa esté inscrita como emisor electrónico en certificación; si falta un trámite del representante legal, pasar a *Necesitamos algo de tu parte* explicando qué y cómo. Solicitar el timbraje de folios de prueba de los tipos que pida el set (boleta 39; según el set, factura 33 y notas 61/56) y descargar los archivos CAF.
5. **En el asistente del cliente:** cargar los CAF (paso 4), probar la conexión (paso 3) y generar y enviar el set de pruebas (paso 5). Seguir las respuestas del SII hasta que acepte; corregir y reenviar si rechaza.
6. **Revisión del cliente:** pasarlo a *Necesitamos algo de tu parte* con instrucciones para revisar las boletas de prueba impresas. Con su visto bueno, *Lista para pasar a producción*.
7. **Producción** (`palena.sii.cl`): con la resolución del SII, solicitar los folios reales, cargarlos y completar el paso 6 del asistente. El servidor debe tener `PARKIA_SII_ALLOW_PRODUCTION=true`. Pasar a *En producción*.
8. **Al terminar:** borrar el certificado del perfil de navegador y del equipo. El certificado sigue cifrado en Parkia para el envío automático de boletas.

## Seguridad y responsabilidad

- El certificado es de una **persona**: lo que se haga con él se le atribuye. Por eso:
  - Solo se descarga con una solicitud abierta (mandato vigente) y con motivo. Si el cliente cancela, la descarga se bloquea.
  - Cada descarga, cambio de estado y la aceptación del mandato (con su texto exacto y versión) quedan en la **bitácora del cliente**, que el cliente puede revisar.
  - En producción, las acciones de plataforma exigen verificación en dos pasos.
- El mandato (`shared/dteAssisted.ts`, versión `DTE_MANDATE_VERSION`) **es un borrador: debe revisarlo un abogado antes de usarlo con clientes reales.** Si cambia el texto, se sube la versión.

## Pendiente / a confirmar con el primer cliente real
- Qué trámites del proceso de certificación exige el SII al representante legal y cuáles puede hacer el titular del certificado.
- Los formularios exactos del timbraje en Maullín y Palena. Con eso se podrá evaluar automatizar la solicitud de folios (botón "Solicitar folios al SII").

## Pruebas
`tests/dte/assisted.test.ts` (servidor, en SQLite, pglite y PostgreSQL) y `tests/e2e/dte-assisted.spec.ts` (de punta a punta: cliente y equipo, con accesibilidad de los diálogos).
