"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { CAMARA } from "./medidas";

/** El lienzo 3D con su cámara y una luz tenue. Se detiene solo cuando no está a la vista. */
export default function Lienzo({ children }: { children: ReactNode }) {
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
        camera={{ fov: 28, position: [0, 0, CAMARA] }}
        onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      >
        <hemisphereLight args={["#FFF3DC", "#3A2E26", 0.13]} />
        {/* Casi horizontales: dibujan a los animales en penumbra. */}
        <directionalLight position={[-4, 1, 10]} intensity={0.5} color="#FFE9C9" />
        <directionalLight position={[0, 1.2, -10]} intensity={1.3} color="#FFE9C9" />
        {children}
      </Canvas>
    </div>
  );
}
