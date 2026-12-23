import type { Metadata } from "next";
import Portada from "@/components/portada/Portada";

export const metadata: Metadata = {
  title: "Museum of Scams",
};

export default function PaginaPortada() {
  return (
    <main>
      <Portada />
    </main>
  );
}
