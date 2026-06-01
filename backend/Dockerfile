# Usamos una imagen ligera de Node.js
FROM node:20-alpine

WORKDIR /app

# Copiamos los archivos de dependencias
COPY package*.json ./
COPY prisma ./prisma/

# Instalamos dependencias de producción
RUN npm install

# Copiamos el resto del código del backend
COPY . .

# Generamos el cliente de Prisma para el entorno Docker
RUN npx prisma generate

# Compilamos TypeScript a JavaScript nativo
RUN npm run build

EXPOSE 4000

# Ejecutamos las migraciones/push antes de arrancar el servidor compilado
CMD npx prisma db push && node dist/index.js