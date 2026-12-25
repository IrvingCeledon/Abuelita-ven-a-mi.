import type { Metadata } from "next";
import Footer from "@/components/footer/Footer";

export const metadata: Metadata = {
  title: "Footer | Museum of Scams",
};

/** Solo para probar el footer aparte. Se va a unir al final de la página principal. */
export default function PaginaFooter() {
  return <Footer />;
}
