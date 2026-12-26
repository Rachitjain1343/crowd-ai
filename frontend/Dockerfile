FROM node:24-alpine
WORKDIR /srv
COPY package*.json .
RUN npm ci
COPY index.html vite.config.js ./
COPY src src
RUN npm run build
CMD ["npm","run","dev","--","--host","0.0.0.0"]
