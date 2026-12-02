# Frontend Encuesta v2.8.0

Compatible con backend PostgreSQL v2.5.0. Render y Neon permanecen iguales.

- Formulario: preferencia con departamento/municipio manuales, contacto opcional y una confirmación. El botón Sugerir municipio usa ubicación exclusivamente en el navegador, sin cambiar los selectores ni guardar coordenadas.
- Mapa: MapLibre GL JS + OpenFreeMap Liberty, sin API key. Límites MINFIN BI, conteos agregados (mínimo 5), colores por opción y pictogramas de cantidad. Requiere Internet y WebGL.
- No se envía ni almacena ubicación GPS individual.

## Instalación y despliegue

Configurar VITE_API_URL con la URL HTTPS real de Render (sin /api).

```sh
npm install
npm run build
```

Netlify usa `netlify.toml`. Publicar `dist`. Node 22. No se necesitan las variables de Google Maps.

## Pruebas

Validar compilación, sesión al recargar, permisos de ubicación, selección manual, mapa, filtros y leyenda con datos ficticios en una instancia de pruebas. El mapa carga recursos de OpenFreeMap y límites geográficos externos.
