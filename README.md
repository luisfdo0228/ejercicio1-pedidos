# Ejercicio 1 - Consulta de Pedidos

Aplicación Vue.js 3 con TypeScript para consulta de pedidos, desarrollada como parte del examen técnico para Desarrollador Full Stack Senior .NET / Vue.js con IA.

## 📋 Descripción

Conversión de prototipo HTML estático a aplicación Vue.js 3 funcional conectada a APIs REST reales.

## 🚀 Tecnologías Utilizadas

- **Vue.js 3** - Framework JavaScript progresivo
- **TypeScript** - Tipado estático para JavaScript
- **Vite** - Build tool rápido
- **Axios** - Cliente HTTP para consumir APIs
- **Bootstrap 5** - Framework CSS
- **XLSX** - Exportación a Excel
- **jsPDF** - Exportación a PDF
- **FontAwesome** - Iconos

## ✨ Funcionalidades

- ✅ Autenticación OAuth2
- ✅ Búsqueda de pedidos con 8 filtros
- ✅ Tabla con 16 columnas de datos
- ✅ Ordenamiento por columnas (click en headers)
- ✅ Estadísticas en tiempo real
- ✅ Exportación a Excel
- ✅ Exportación a PDF
- ✅ Filtros avanzados (monto, palabras clave)
- ✅ Modal de detalle completo
- ✅ Diseño responsive

## 🛠️ Instalación

```bash
# Instalar dependencias
npm install

# Ejecutar en modo desarrollo
npm run dev

# Compilar para producción
npm run build
```

## 🌐 API

La aplicación se conecta a:
- **URL Base:** `http://108.60.201.12/WebApiLicitacionesCaasim`
- **Autenticación:** OAuth2 (grant_type: password)
- **Endpoint:** `/api/pedido/ListaSelAll`

## 📁 Estructura del Proyecto

```
ejercicio1-pedidos/
├── src/
│   ├── types/
│   │   └── pedido.types.ts      # Interfaces TypeScript
│   ├── services/
│   │   ├── api.service.ts       # Servicio de autenticación
│   │   └── pedido.service.ts    # Servicio de pedidos
│   ├── App.vue                  # Componente principal
│   ├── main.ts                  # Entry point
│   └── style.css                # Estilos globales
├── public/
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 🎯 Desarrollo con Vibe Coding

Este proyecto fue desarrollado utilizando **Claude Code** como herramienta de Vibe Coding, completando el ejercicio en aproximadamente 30 minutos.

### Prompts Principales Utilizados:

1. "necesito primero instalar las herramientas necesarias"
2. "Crear proyecto Vue.js 3 con Vite + TypeScript"
3. "Crear servicios para conectar con la API REST"
4. "la página se ve en blanco" (debugging)
5. "compara contra el html inicial"

## 👨‍💻 Autor

Desarrollado como parte del examen técnico - Enero 2025

## 📝 Notas

- La aplicación requiere conexión a internet para acceder a las APIs
- Las credenciales por defecto son: `admin` / `admin`
- La base de datos remota puede no tener datos para todos los años
