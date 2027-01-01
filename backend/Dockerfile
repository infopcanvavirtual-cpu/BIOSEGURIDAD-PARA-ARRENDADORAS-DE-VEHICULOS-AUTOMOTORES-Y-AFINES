# Se construye desde la raíz del repositorio (ver docker-compose.yml: context: ..)
# para incluir el curso, que el backend sirve en /curso.
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production RAIZ_CURSO=/app/curso
COPY backend/package*.json ./
RUN npm install --omit=dev
COPY backend/src ./src
COPY index.html ./curso/index.html
COPY css ./curso/css
COPY js ./curso/js
COPY data ./curso/data
COPY unidades ./curso/unidades
COPY assets ./curso/assets
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost:3000/salud || exit 1
CMD ["node", "src/server.js"]
