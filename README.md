# BioAtlas

## Propósito

BioAtlas es una aplicación móvil para explorar la biodiversidad de Valdivia y compartir avistamientos de la comunidad.

## Funcionalidades

- Explorar un mapa con zonas y registros de biodiversidad.
- Consultar información de especies y biotopos.
- Crear una cuenta y registrar avistamientos con ubicación mediante GPS o selección en el mapa.
- Tomar fotos, grabar videos o adjuntar archivos de la galería al registrar un avistamiento.
- Consultar el estado de los aportes y publicar los aprobados mediante revisión administrativa.
- Incorporar observaciones de fuentes como iNaturalist y GBIF.

## Arquitectura de software

Arquitectura cliente-servidor con un backend monolítico modular, organizado por funciones: usuarios, avistamientos, zonas y archivos.

- **Aplicación móvil:** React Native, Expo y TypeScript.
- **Backend:** Node.js, Fastify y TypeScript, alojado en Render.
- **Datos y consultas geográficas:** PostgreSQL con PostGIS en Supabase.
- **Metadatos de fotos y videos:** MongoDB Atlas.
- **Almacenamiento de archivos:** Supabase Storage.
- **Mapa:** Leaflet y OpenStreetMap.

La aplicación se comunica con el backend mediante HTTPS. El backend valida las solicitudes y controla el acceso a los datos y archivos.

## Equipo

| Participante      | Rol           |
| ----------------- | ------------- |
| Carlos Valenzuela | Product Owner |
| Pablo Muñoz       | Scrum Master  |
| Gustavo Fernández | Desarrollador |
| Ricardo Lepin     | Desarrollador |
| Dylan Moraga      | Desarrollador |
