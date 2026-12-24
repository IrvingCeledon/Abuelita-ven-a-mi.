import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

/** Copia un modelo y lo deja mate, como los animales: sin manchas blancas de reflejo. */
export function copiarMate(original: THREE.Object3D) {
  const copia = clone(original);
  copia.traverse((objeto) => {
    if (!(objeto instanceof THREE.Mesh)) return;
    objeto.frustumCulled = false;
    objeto.material = objeto.material.clone();
    objeto.material.roughness = 1;
    objeto.material.metalness = 0;
  });
  return copia;
}
