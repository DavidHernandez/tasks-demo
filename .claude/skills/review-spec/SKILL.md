---
name: review-spec
description: "Revisa el código que implementa una spec con tres agentes revisores, en un informe. Úsalo cuando pidan revisar una spec de openspec/specs/ o lancen /review-spec <spec>."
argument-hint: "<spec>"
---
Revisa el código que implementa la spec indicada: $ARGUMENTS

1. Lee la spec indicada en `openspec/specs/<spec>/spec.md`.
   ¿No te la indican, o no existe? Lista las carpetas de `openspec/specs/` y pregunta cuál.
2. Localiza el código y los tests que la implementan (rutas, servicios, validación, componentes y sus tests). Haz una lista de ficheros concreta.
3. Lanza en paralelo, en segundo plano, con la ruta de la spec y esa lista de ficheros:
   - `code-reviewer`
   - `spec-conformance-reviewer`
   - `test-coverage-reviewer`
   A cada uno pásale solo la ruta de la spec y la lista de ficheros; que no reciba tus conclusiones.
4. Cuando terminen los tres, une sus hallazgos: quita duplicados (si dos revisores ven lo mismo, déjalo una vez y nombra a ambos) y agrupa por gravedad: HIGH, MEDIUM, LOW.
5. Veredicto:
   - **NOT READY** si hay algún HIGH, o si algún escenario de la spec no se cumple.
   - **READY WITH FIXES** si solo hay MEDIUM o LOW.
   - **READY** si los tres devuelven NO FINDINGS.
6. Guarda `review-report.md` en la raíz del repo con este formato y muéstralo resumido:

   ```markdown
   # Revisión: <spec>

   Veredicto: <READY | READY WITH FIXES | NOT READY>

   | Gravedad | Hallazgo | Fichero | Revisor |
   | -------- | -------- | ------- | ------- |
   | HIGH     | …        | fichero:línea | spec-conformance-reviewer |
   ```

No arregles nada: ni código, ni tests, ni la spec. Solo el informe.
