import type { Service } from "./model";

export const servicePresentation: Record<
  Service["category"],
  { image: string; alt: string; description: string }
> = {
  Polygel: {
    image: "/images/services/polygel.png",
    alt: "Modelado de una uña con polygel en tono nude",
    description: "Estructura y largo con gel modelable.",
  },
  "Soft gel": {
    image: "/images/services/soft-gel.png",
    alt: "Colocación de un tip transparente de soft gel",
    description: "Extensiones con tips de gel.",
  },
  Semipermanente: {
    image: "/images/services/semipermanente.png",
    alt: "Esmaltado en gel sobre uñas cortas en tono lavanda",
    description: "Color y brillo con esmalte en gel.",
  },
  "Base rubber": {
    image: "/images/services/base-rubber.png",
    alt: "Uñas naturales cortas con una base de refuerzo rosada",
    description: "Base flexible que refuerza tu uña natural.",
  },
  Tradicional: {
    image: "/images/services/tradicional.png",
    alt: "Aplicación de esmalte tradicional ciruela en uñas cortas",
    description: "Esmaltado clásico de secado al aire.",
  },
  "Ondulado de pestañas": {
    image: "/images/services/pestanas.png",
    alt: "Pestañas naturales con una curvatura suave",
    description: "Curvatura para tus pestañas naturales.",
  },
  Depilación: {
    image: "/images/services/depilacion.png",
    alt: "Aplicación de cera depilatoria sobre la parte baja de una pierna",
    description: "Elige una o varias zonas.",
  },
  Remiendos: {
    image: "/images/services/polygel.png",
    alt: "Reparación individual de una uña",
    description: "Repara las uñas que necesites. Cada uña suma 10 minutos y un valor base de $10.000.",
  },
};
