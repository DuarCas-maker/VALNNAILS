import fs from "node:fs/promises";
import { initialCatalog } from "../src/lib/catalog";
async function main() {
  await fs.mkdir("data", { recursive: true });
  const rows = [
    [
      "servicio_id",
      "categoria",
      "variante",
      "base_cop",
      "maximo_mostrado_cop",
      "duracion_minutos",
      "activo",
    ],
    ...initialCatalog().map((s) => [
      s.id,
      s.category,
      s.name,
      s.baseCOP,
      Math.round((s.baseCOP * 130) / 100),
      s.durationMin,
      s.active,
    ]),
  ];
  const csv =
    rows
      .map((row) =>
        row
          .map((cell) => '"' + String(cell).replaceAll('"', '""') + '"')
          .join(","),
      )
      .join("\r\n") + "\r\n";
  await fs.writeFile("data/catalogo.csv", csv, "utf8");
  console.log(
    "Catálogo inicial exportado: 17 opciones, sin datos de clientas.",
  );
}
void main();
