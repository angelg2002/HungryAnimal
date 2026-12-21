# Lista de Chequeo de Calidad y DoD (PSP / ISO 25010) - HungryAnimal

- [ ] Código probado localmente en navegador sin errores en consola.
- [ ] Sintaxis verificada (`node --check`).
- [ ] Enlaces externos (WhatsApp, APIs) sanitizados con `encodeURIComponent()` y sin URLs placeholder.
- [ ] Operaciones CRUD en UI con actualización inmutable (`filter` / re-render).
- [ ] Regla logística `T+2 días` validada en el checkout antes de enviar la orden.
- [ ] Cambios subidos en rama `feature/...` y revisados vía Pull Request antes de `main`.