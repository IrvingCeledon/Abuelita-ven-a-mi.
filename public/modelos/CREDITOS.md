# Modelos 3D

Paquete «Animated Enemies» de Quaternius, licencia CC0 (dominio público).
Origen: https://poly.pizza/bundle/Animated-Enemies-a53OJwHrhh

Modelo «Man» de Polygonal Mind, licencia CC0 (dominio público).
Origen: https://poly.pizza/m/nbLBTJMg0b

Computer 90s by Charlie [CC-BY] via Poly Pizza.
Origen: https://poly.pizza/m/Bw55oYsbp8

Modelo «Woman» (`abuelita.glb`) de Polygonal Mind, licencia CC0 1.0 (dominio público).
Origen: https://poly.pizza/m/MecWbYSEVe

TIME HOTEL 1.20 (`mobil.glb`, teléfono) by S. Paul Michael [CC-BY 3.0] via Poly Pizza.
Origen: https://poly.pizza/m/9rYdZAy5hZQ

Coffee Shop (`coffe_shop.glb`) by majesticmaje [CC-BY 3.0] via Poly Pizza.
Origen: https://poly.pizza/m/FDG8rFhvv7

`avispa.glb` está modificada: el original traía 6 vértices con pesos inválidos (NaN) y se repararon.

`rata.glb` está modificada: se le agregaron ojos (con un pequeño brillo mate), boca con incisivos y bigotes unidos al esqueleto de la cabeza (`Head` y `Neck`) para que se muevan con todas sus animaciones.

`estafador.glb` es «Man» modificado: se le pusieron huesos y se sentó. `Man.glb` es el original y el sitio no lo usa.

`abuelita.glb` está modificado: se le agregaron huesos en torso, cabeza y brazos, se animaron sus ojos y boca originales con morph targets (`feliz`, `sorprendida`, `parpadeo`) y se separaron las manos para el zoom al teléfono.

`coffe_shop.glb` está modificado: se convirtió a ejes Y-up centrado en la persona sentada en la barra, se escaló para emparejarse con `mobil.glb`, se agregaron huesos a la persona de la barra (`personaBarra`) para animar su torso, cabeza y brazos sosteniendo el teléfono, se le agregó boca y labios unidos al hueso `cabeza`, se retiró al obrero (movido a `obrero.glb`) y se optimizó geometría fuera de cuadro para web.

`obrero.glb` se extrajo y re-riggeó en Blender a partir de `coffe_shop.glb` (mismo autor y licencia CC-BY 3.0, majesticmaje): se limpió la malla con Merge by Distance, se creó un esqueleto nuevo en torso, cabeza, clavículas, brazos, antebrazos y manos, y se suavizaron los pesos de hombros para posarlo frente a la laptop.

# Letras

Big Shoulders y Figtree, de Google Fonts, con licencia SIL Open Font License 1.1. Están en `src/components/base/letras/`.
