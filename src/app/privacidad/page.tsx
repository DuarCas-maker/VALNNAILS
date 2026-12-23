import Link from "next/link";
import { Brand } from "@/components/brand";
export default function Privacy() {
  return (
    <main className="privacy-page">
      <Brand />
      <h1>Privacidad de tus datos</h1>
      <p>
        Usamos tu nombre, número de WhatsApp, correo electrónico, servicios seleccionados y horario
        para organizar tu cita y registrar la atención. Si declaras un abono,
        guardamos su valor y comprobante para verificarlo.
      </p>
      <p>
        La administradora de esta agenda puede consultar y corregir esos
        registros. Los datos de la agenda y los comprobantes se conservan en
        servicios de almacenamiento con acceso restringido. No publicamos tus
        datos ni tus comprobantes.
      </p>
      <p>
        Para consultar, actualizar o solicitar la supresión de tus datos,
        comunícate con la persona que te compartió el enlace de reserva. Los
        movimientos y correcciones necesarios para gestionar citas y pagos
        conservan un historial administrativo.
      </p>
      <p>
        No enviamos correos ni mensajes automáticos por WhatsApp, ni procesamos
        pagos en línea.
      </p>
      <Link className="button secondary" href="/">
        Volver a reservar
      </Link>
    </main>
  );
}
