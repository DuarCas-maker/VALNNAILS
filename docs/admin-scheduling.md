# Agendamiento y acceso administrativo

## Cuenta con contraseña
Se conserva el acceso con Google. El método nuevo usa Supabase Auth y permite únicamente el correo configurado en `ADMIN_EMAIL`, confirmado en Auth.

En el proyecto Supabase de VALNNAILS, abre Authentication → Users → Add user y crea la cuenta del mismo correo con contraseña privada y correo confirmado. No compartas la contraseña por chat ni la pongas en variables de entorno. Si el usuario ya existe, conserva su identidad y gestiona el restablecimiento mediante las herramientas de administración de Supabase Auth. La aplicación no incluye registro público ni recuperación automática por correo.

No se necesita una variable de contraseña ni exponer una clave Supabase en el navegador. Se reutiliza la conexión privada existente. La sesión por contraseña dura como máximo una hora y exige volver a ingresar al expirar; Google mantiene la duración anterior. Salir elimina ambos métodos de la sesión del navegador. La conexión persistente de Calendar permanece independiente.

## Operación
- Agendamiento: día, semana y mes; buscar, filtrar empleada/estado y elegir fecha. Un bloque representa un servicio con el color y nombre de quien lo atiende. Los conflictos se señalan y se explican en el detalle.
- Registrar agendamiento crea una cita futura, permite asignación individual o de toda la cita y sincroniza un evento Google. Puede ser para hoy; valida cupos, horario, bloqueos, margen y empleadas. Ocupa cupo del formulario público. No equivale a cobrar un servicio realizado.
- Editar agendamiento permite contacto, servicios, fecha/hora y empleadas. Los servicios que permanecen retienen precio/duración históricos. Para cancelación y registro realizado se usan las acciones del detalle.
- Servicios realizados → Registros → Registrar servicio: resumen a la izquierda en escritorio y arriba en móvil, fichas con Anterior/Siguiente, Añadir otro servicio y revisión de cobro. Extras y abonos se conservan.
- Equipo: elegir color y pulsar Guardar color. Los nombres acompañan siempre los colores.

## Publicación
Antes de desplegar, aplicar con respaldo y autorización la migración `20261222000731_employee_calendar_color.sql`. Es aditiva y conserva RLS/grants. Reversa SQL en `supabase/rollback/`; puede conservarse la columna al revertir solo código. La reversa SQL pierde únicamente los colores personalizados; guardar respaldo antes.

El árbol ya contenía cambios pendientes de tipos y alineación de la migración base Supabase. Preservarlos y revisar sus requisitos al preparar el commit; no publicar una referencia a tipos sin incluir su archivo.

## Verificación local
`npm run check`. Para una demostración aislada en PowerShell, definir `VALNNAILS_QA=true`, `PORT=3107`, `DATA_DIR=./.data/qa-admin-scheduling` y ejecutar `npm run dev:demo`. La salida de Next se separa en `.data/qa-next-build`, sin interrumpir otro servidor local. Next puede agregar rutas de tipos a `tsconfig.json`; revisar esos cambios generados al terminar.

Responsive comprobado en navegador a 360, 768 y 1280 CSS px. Calendario semanal/mensual y tablas anchas usan desplazamiento dentro del panel; Día ofrece una vista estrecha. Falta comprobación en teléfonos físicos y aceptación del login real después de crear la cuenta y publicar.
