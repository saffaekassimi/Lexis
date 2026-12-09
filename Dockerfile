FROM node:22-slim

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY package.json ./
RUN npm install --no-audit --no-fund

COPY . .
RUN npm run build && mkdir -p /app/data

EXPOSE 3000

CMD ["npm", "run", "start"]
