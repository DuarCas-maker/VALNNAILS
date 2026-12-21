import Link from "next/link";
import { BUSINESS_NAME, businessName } from "@/lib/branding";
export function Brand({
  name = BUSINESS_NAME,
  small = false,
}: {
  name?: string;
  small?: boolean;
}) {
  return (
    <Link
      href="/"
      className={"brand" + (small ? " brand-small" : "")}
      aria-label={businessName(name) + " · Inicio"}
    >
      <span className="brand-mark" aria-hidden="true">
        V
      </span>
      <span className="brand-name">
        {businessName(name)}
        <small>AGENDA DE SERVICIOS</small>
      </span>
    </Link>
  );
}
export function Botanical() {
  return (
    <svg
      className="botanical"
      viewBox="0 0 220 250"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M106 246C83 179 154 111 116 28M103 197C64 183 45 159 44 134C73 136 93 155 103 177M113 151C150 151 180 129 181 105C151 105 127 122 113 143M120 107C91 90 79 68 87 43C112 51 123 71 120 98M118 62C139 51 149 34 144 13C125 19 117 35 118 52"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <circle cx="116" cy="23" r="6" stroke="currentColor" />
    </svg>
  );
}
