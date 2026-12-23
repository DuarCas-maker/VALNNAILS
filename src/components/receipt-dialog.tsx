"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { Download, RefreshCw } from "lucide-react";
import { Dialog } from "./dialog";

export function ReceiptDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const [image, setImage] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const source = "/api/receipts/" + encodeURIComponent(id);
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    async function load() {
      try {
        const response = await fetch(source, {
          credentials: "same-origin", cache: "no-store", signal: controller.signal,
        });
        if (response.status === 401)
          throw new Error("Tu sesión venció. Vuelve a iniciar sesión para ver el comprobante.");
        if (!response.ok) throw new Error("No se pudo cargar el comprobante. Inténtalo de nuevo.");
        const blob = await response.blob();
        if (!["image/jpeg", "image/png", "image/webp"].includes(blob.type) || !blob.size)
          throw new Error("No se pudo abrir la imagen del comprobante.");
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setImage(objectUrl);
      } catch (cause) {
        if (!controller.signal.aborted)
          setError(cause instanceof Error && !(cause instanceof TypeError)
            ? cause.message : "No se pudo cargar el comprobante. Revisa la conexión e inténtalo de nuevo.");
      }
    }
    void load();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [source, attempt]);
  function retry() {
    setImage(null);
    setError("");
    setAttempt(value => value + 1);
  }
  return (
    <Dialog title="Comprobante del abono" onClose={onClose} wide>
      <div className="receipt-viewer" aria-busy={!image && !error}>
        {!image && !error && <p role="status">Cargando comprobante…</p>}
        {error && <div role="alert">
          <p className="error-message">{error}</p>
          <button type="button" className="button secondary" onClick={retry}>
            <RefreshCw size={16} /> Reintentar
          </button>
        </div>}
        {image && !error && <Image
          src={image} alt="Imagen del comprobante del abono" width={1200} height={1600}
          unoptimized onError={() => setError("No se pudo abrir la imagen del comprobante.")}
        />}
      </div>
      <div className="modal-actions wrap">
        <button type="button" className="button secondary" onClick={onClose}>Cerrar</button>
        {image && !error && <a className="button" href={source + "?download=1"} download>
          <Download size={17} /> Descargar imagen
        </a>}
      </div>
    </Dialog>
  );
}
