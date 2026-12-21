# Descubrimiento de la aplicación de reservas

Estado: clarificación cerrada con la respuesta 38A. Este archivo conserva las respuestas confirmadas; la especificación y el diseño viven en specs/agenda-servicios/.

## Objetivo y alcance expresado

Aplicación web con enlace público compartible manualmente por WhatsApp para reservar fecha, hora y servicios, capturar nombre y número de WhatsApp de la clienta e indicar un abono de dinero.

Administración para gestionar disponibilidad, citas, asignación interna de empleados, verificación de abonos y registro de servicios realizados. Integración con Google Calendar; registros inicialmente en Google Sheets, con intención de migrar a SQL posteriormente. Destino de despliegue expresado: Dokploy. La publicación en producción requiere autorización explícita del objetivo y entorno.

## Respuestas confirmadas — ronda 1

| Pregunta | Respuesta | Decisión |
|---|---|---|
| 1 | A | “Bono” se refiere a un abono de dinero pagado anticipadamente. |
| 2 | A | Polygel: baño o mantenimiento $100.000; montura $120.000. |
| 3 | A | Una cita admite varios servicios de diferentes categorías. |
| 4 | B | Existen varios empleados. La organización pública por disponibilidad individual planteada inicialmente se corrige con las respuestas 12 y 14: la clienta no elige empleados y la administradora los asigna internamente. |
| 5 | A | La duración depende del servicio o variante; las duraciones se suman cuando se combinan servicios. |
| 6 | A | La reserva queda confirmada al completar el registro; no exige abono ni aprobación previa. |
| 7 | C | El registro de servicios realizados puede partir de una cita o crearse sin cita previa. |
| 8 | B | Crear eventos en Google Calendar y tener en cuenta los eventos ocupados al ofrecer horarios. La pregunta 21 confirma varios cupos simultáneos; falta concretar el alcance de los bloqueos por eventos externos. |
| 9 | B | Los registros iniciales se guardan en Google Sheets. |
| 10 | A | Una única administradora accede mediante una cuenta de Google autorizada. |

## Respuestas confirmadas — ronda 2

| Pregunta | Respuesta | Decisión |
|---|---|---|
| 11 | B | Distintos servicios de una misma cita pueden asignarse a diferentes empleados. |
| 12 | Otra, definida por el usuario | La clienta registra servicios y horario; la administradora asigna los empleados desde el panel. |
| 13 | Otra, definida por el usuario | Una única cuenta personal de Google se utilizará para las integraciones. Se configurará GCP para habilitar las APIs. No se exige una cuenta empresarial. La pregunta 25 confirma un calendario separado dentro de esa cuenta. |
| 14 | Aclaración del usuario | La asignación de empleados es interna. Las preguntas 21 y 23 confirman cupos simultáneos configurables y un horario general semanal con excepciones. |
| 15 | B | Si la clienta declara un abono, registra su valor y adjunta una imagen del comprobante. La administradora verifica el abono. |
| 16 | A | Cada servicio realizado tiene precio base, extra editable y total del servicio. |
| 17 | Otra, definida por el usuario | Mostrar un rango por servicio: mínimo igual al precio base; máximo mostrado igual al precio base multiplicado por 1,30. La pregunta 24 confirma que es una estimación y no un límite del cobro final. |
| 18 | B, con duraciones entregadas | Precargar las duraciones indicadas en el catálogo de este documento. La pregunta 22 confirma que “ambos” suma los tiempos de manos y pies. |
| 19 | B | Solo la administradora cancela o reprograma; la clienta debe contactarla. |
| 20 | Alcance expresado por el usuario | Disponer del enlace público del calendario para compartirlo manualmente por WhatsApp, estructura y lógica de datos, y panel para administrar registros y disponibilidad. No se han solicitado envíos automáticos. |

## Respuestas confirmadas — ronda 3

| Pregunta | Respuesta | Decisión |
|---|---|---|
| 21 | B | Varias clientas pueden reservar en horarios coincidentes. El máximo de citas simultáneas se configura desde administración. |
| 22 | B | Semipermanente de manos y pies dura 180 minutos; tradicional de manos y pies dura 120 minutos. |
| 23 | A | Configurar un horario semanal general del negocio, con descansos y bloqueos por fechas especiales. |
| 24 | A | El rango público es orientativo. El valor final puede superar base +30 % según los extras registrados. |
| 25 | A | Las citas aparecen en un calendario separado dentro de la misma cuenta personal de Google. |
| 26 | A | Registrar total, abono verificado, saldo restante y estado pagado o pendiente. |
| 27 | A | Google Sheets se utiliza para consulta; las modificaciones se realizan desde el administrador de la aplicación. |
| 28 | A | Moneda: pesos colombianos (COP). Zona horaria: America/Bogota. |
| 29 | B | Nombre provisional: “Agenda de servicios”. El nombre definitivo se definirá después. |
| 30 | A | Estilo visual: tonos nude y crema, con detalles dorados. |

## Respuestas confirmadas — ronda 4

| Pregunta | Respuesta | Decisión |
|---|---|---|
| 31 | B | Anticipación mínima: 24 horas. Configurable desde administración. |
| 32 | Otra, definida por el usuario | Las clientas pueden reservar hasta una semana (7 días) hacia adelante. Configurable desde administración. |
| 33 | B | Ofrecer horas de inicio cada 30 minutos. |
| 34 | B | Dejar un margen de 15 minutos entre citas; este margen consume disponibilidad. Configurable desde administración. |
| 35 | A | Los eventos manuales marcados como ocupados en el calendario de citas bloquean todos los cupos durante su duración. Las reservas de la aplicación consumen un cupo cada una. El calendario personal principal no bloquea la disponibilidad. |
| 36 | B | Mover o eliminar citas desde Google Calendar debe sincronizar esos cambios con la aplicación. |
| 37 | A | Los servicios registrados permiten correcciones con historial y anulación conservando sus datos. |

## Catálogo y duraciones entregadas

Moneda confirmada: pesos colombianos (COP). Zona horaria confirmada: America/Bogota. El extremo superior del rango es un cálculo del 130 % del precio base, no un recargo aplicado automáticamente ni un límite del valor final.

| Servicio | Variante o zona | Precio base / mínimo mostrado | Máximo mostrado (+30 %) | Duración en minutos |
|---|---|---:|---:|---|
| Polygel | Baño o mantenimiento | $100.000 | $130.000 | 150 |
| Polygel | Montura | $120.000 | $156.000 | 150 |
| Soft gel | Mantenimiento | $80.000 | $104.000 | 150 |
| Soft gel | Montura | $100.000 | $130.000 | 150 |
| Semipermanente | Manos | $50.000 | $65.000 | 90 |
| Semipermanente | Pies | $50.000 | $65.000 | 90 |
| Semipermanente | Ambos | $100.000 | $130.000 | 180 |
| Base rubber | Sin variante | $90.000 | $117.000 | 90 |
| Tradicional | Manos | $25.000 | $32.500 | 60 |
| Tradicional | Pies | $40.000 | $52.000 | 60 |
| Tradicional | Ambos | $65.000 | $84.500 | 120 |
| Ondulado de pestañas | Sin variante | $50.000 | $65.000 | 60 |
| Depilación | Cejas | $12.000 | $15.600 | 10 |
| Depilación | Bigote | $8.000 | $10.400 | 5 |
| Depilación | Piernas | $50.000 | $65.000 | 30 |
| Depilación | Axilas | $20.000 | $26.000 | 15 |
| Depilación | Bikini | $70.000 | $91.000 | 60 |

Duraciones expresadas por categoría:
- Polygel: 2 horas y media.
- Soft gel: 2 horas y media.
- Semipermanente: 1 hora y media por manos o pies; 3 horas para ambos.
- Base rubber: 1 hora y media.
- Tradicional: 1 hora por manos o pies; 2 horas para ambos.
- Ondulado de pestañas: 1 hora.
- Depilación: cejas 10 minutos; bigote 5 minutos; piernas 30 minutos; axilas 15 minutos; bikini 1 hora.

Selecciones:
- Una variante por categoría cuando existen alternativas, como manos, pies o ambos.
- Depilación permite seleccionar varias zonas.
- Una cita puede combinar varias categorías.
- Los extras se registran durante el registro administrativo del servicio realizado; no se calculan automáticamente como un recargo del 30 %.

## Cierre de clarificación — ronda 5

- Pregunta 38, respuesta A: sincronizar el cambio hecho en Google y marcar la cita con un conflicto visible en administración. No restaurar el horario anterior ni exigir aprobación previa del cambio.
- No quedan preguntas de negocio abiertas. Correo autorizado, credenciales, dominio, horario real, cupo y empleados se configurarán antes de habilitar reservas reales.

## Evidencia y límites del trabajo

- La carpeta VALE estaba vacía durante la inspección.
- Se revisaron referencias locales de Docker y Dokploy en otro proyecto, sin modificarlo.
- Al cerrar la clarificación se crean los artefactos SDD en specs/agenda-servicios/. La evidencia posterior se mantendrá en verification.md.
- No se han creado recursos de GCP, hojas de Google Sheets, archivos en Drive ni eventos de Google Calendar.
- No se han realizado push, despliegues ni modificaciones en infraestructura.
