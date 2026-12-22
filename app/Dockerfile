FROM node:22-alpine
WORKDIR /app
COPY . .
RUN mkdir -p /datos && chown node:node /datos
ENV NODE_ENV=production DATOS=/datos PORT=3000 TZ=Europe/Madrid
USER node
VOLUME /datos
EXPOSE 3000
HEALTHCHECK CMD wget -qO- http://localhost:3000/salud || exit 1
CMD ["node", "--disable-warning=ExperimentalWarning", "src/servidor/index.js"]
