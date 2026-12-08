# PulsoCiudadano GT — Frontend v10

Requiere backend v8. Netlify: mantener VITE_API_URL, NODE_VERSION=22, build `npm run build`, publish `dist`.

Encuesta: selectores departamento → municipio → barrio o colonia (si está disponible), consentimiento breve y envío. No solicita datos personales, dirección ni GPS. Contacto: registro voluntario independiente con nombre, apellidos, teléfono, mismos selectores y consentimiento propio. Los barrios se administran en Administración. Al cambiar departamento se limpia municipio y barrio; al cambiar municipio se limpia barrio. Los reportes y CSV usan los tres filtros y mantienen rangos de diez a partir de diez registros; sin desglose candidato-territorio. No eliminar Neon. Desplegar backend primero.

Pruebas manuales: crear barrios ficticios en dos municipios, comprobar la cascada y los reinicios, registrar encuesta de prueba, comprobar que no se envía contacto o GPS, y probar reportes con grupos ficticios suficientes. No contaminar producción.
