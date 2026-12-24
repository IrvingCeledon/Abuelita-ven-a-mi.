"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Canvas } from "@react-three/fiber";
import LuzTenue from "./LuzTenue";
import { CAMARA, VISTA } from "./medidas";

/**
 * El lienzo 3D con su cámara y una luz tenue. Todo lo 3D va adentro.
 *
 * ? Se detiene solo cuando no está a la vista, para no gastar batería.
 */
export default function Lienzo({
  children,
  luzTenue,
}: {
  children: ReactNode;
  /** Opcional: qué tan fuerte es la luz tenue en cada cuadro. 1 es lo normal. */
  luzTenue?: RefObject<number>;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!caja.current) return;
    const vigia = new IntersectionObserver(([entrada]) => setVisible(entrada.isIntersecting));
    vigia.observe(caja.current);
    return () => vigia.disconnect();
  }, []);

  return (
    <div ref={caja} style={{ width: "100%", height: "100%" }} aria-hidden>
      <Canvas
        flat
        shadows="variance"
        dpr={[1, 1.75]}
        frameloop={visible ? "always" : "never"}
        camera={{ fov: VISTA, position: [0, 0, CAMARA] }}
        onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      >
        <LuzTenue fuerza={luzTenue} />
        {children}
      </Canvas>
    </div>
  );
}
