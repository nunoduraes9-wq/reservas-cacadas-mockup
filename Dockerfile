# Mockup "Jornada": constrói a app e serve-a com nginx.
#   docker build -t jornada-mockup .
#   docker run --rm -p 8080:8080 jornada-mockup

FROM node:20.18-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Os testes correm aqui: se falharem, a imagem não é criada.
RUN npm test && npm run build

FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
# A imagem do nginx corre como root por omissão; aqui só precisa de escrever na cache e no pid.
RUN chown -R nginx:nginx /var/cache/nginx /usr/share/nginx/html \
 && touch /var/run/nginx.pid && chown nginx:nginx /var/run/nginx.pid
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1
