# Prompt: manual de usuario a partir de las specs

Demo 1. Pega este prompt tal cual en Claude Code o en GitHub Copilot (modo Agent), abierto en la raíz del repo. No necesita ficheros de agente.

---

Crea un manual de usuario final para este gestor de tareas a partir de las specs de OpenSpec.

1. Lista cada carpeta de capacidad en openspec/specs/.
2. Lanza un subagente por capacidad, todos en paralelo.
   Cada uno lee solo su spec.md y escribe una sección
   para el usuario: qué hace, cómo se usa paso a paso,
   qué errores puede ver y cómo resolverlos.
   Lenguaje sencillo, sin código.
3. Cuando terminen todos, únelas en
   docs/user-manual.md con un índice, una breve
   sección «Primeros pasos» y un tono uniforme.
   Al final, lista como preguntas abiertas las
   specs que no estén claras.
