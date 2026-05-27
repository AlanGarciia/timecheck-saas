# TIMECHECK SAAS

¡Bienvenido a **TimeCheck SaaS Pro**! Una plataforma profesional, robusta y escalable de control horario empresarial con arquitectura multi-inquilino (*multi-tenant*). El sistema está diseñado para que múltiples empresas puedan registrarse de forma independiente, aislando por completo los datos de sus plantillas y automatizando el cómputo de jornadas laborales.

---

## Características Principales

- **Arquitectura Multi-Empresa (SaaS):** Los administradores registran su empresa y obtienen un código único e intransferible. Los empleados se vinculan a la organización usando dicho código.
- **Seguridad de Nivel Producción:** Autenticación basada en **JWT (JSON Web Tokens)** almacenados en **Cookies seguras `HttpOnly`**, blindando la aplicación contra ataques XSS y CSRF.
- **Validación Estricta de Datos:** Implementación de **Zod** en el backend para la sanitización y verificación de formatos, coordenadas geográficas y payloads en tiempo real.
- **Cálculo Automático de Jornada:** El sistema detecta de forma inteligente el último fichaje de entrada (`IN`) cuando un empleado marca la salida (`OUT`), calculando y almacenando los minutos exactos trabajados.
- **Geolocalización y Auditoría:** Captura opcional de coordenadas GPS y registro automático del dispositivo (`User-Agent`) desde el que se realiza cada fichaje.
- **Panel de Supervisión Global:** Interfaz de administración protegida por rol (`ADMIN`) que restringe la visualización de datos únicamente a los miembros de su propia organización.

---

## Tecnologías Utilizadas

### Backend (Servidor API Rest)
- **Node.js & Express:** Entorno de ejecución y framework ágil para el enrutamiento.
- **TypeScript:** Tipado estricto para un mantenimiento de código libre de errores.
- **Prisma ORM:** Modelado de datos robusto y migraciones automatizadas.
- **SQLite:** Base de datos relacional ligera integrada ideal para desarrollo.
- **Zod:** Esquemas de validación de datos en puntos de entrada.
- **Bcryptjs & JWT:** Cifrado de contraseñas de alta seguridad y tokens de sesión.

### Frontend (Cliente Web UI)
- **React (Vite):** Biblioteca SPA de alto rendimiento para interfaces dinámicas.
- **Tailwind CSS:** Estilizado moderno empleando efectos avanzados de desenfoque (`backdrop-blur`) y gradientes de color dinámicos.
- **Zustand:** Almacén y gestión de estado global ligero y moderno en sustitución de Redux.
- **React Router Dom:** Enrutamiento nativo con protectores de rutas (*Guards*) según el estado de sesión y rol del usuario.

---

## Estructura del Repositorio

El proyecto está organizado como un **Monorepo**:
```text
timecheck/
├── backend/     # Código de la API, base de datos y lógica de negocio (Puerto 4000)
├── frontend/    # Interfaz de usuario en React con Vite (Puerto 5173)
└── README.md    # Documentación del sistema

🔧 Instalación y Puesta en Marcha
Sigue estos pasos en orden para clonar, configurar y ejecutar el proyecto localmente desde cero en tu máquina:

1. Clonar el repositorio
Abre tu terminal, clona el proyecto y accede a la carpeta raíz:

Bash
git clone [https://github.com/TU_USUARIO/TU_REPOSITORIO.git](https://github.com/TU_USUARIO/TU_REPOSITORIO.git)
cd timecheck
2. Configurar y Levantar el Backend
Abre una terminal dedicada para el servidor del backend y ejecuta los siguientes comandos:

Bash
# 1. Entrar a la carpeta del backend
cd backend

# 2. Instalar todas las dependencias del servidor
npm install

# 3. Inicializar y sincronizar la base de datos local con el esquema de Prisma
npx prisma db push

# 4. (Opcional) Generar el cliente interno de Prisma
npx prisma generate

# 5. Arrancar el servidor en modo desarrollo
npm run dev
El servidor backend se iniciará correctamente en: http://localhost:4000

3. Configurar y Levantar el Frontend
Abre una segunda terminal diferente en la raíz del proyecto para lanzar la interfaz de usuario:

Bash
# 1. Entrar a la carpeta del frontend
cd frontend

# 2. Instalar las dependencias del cliente web
npm install

# 3. Arrancar la aplicación de React con Vite
npm run dev
La aplicación web se compilará y se abrirá automáticamente en tu navegador en: http://localhost:5173