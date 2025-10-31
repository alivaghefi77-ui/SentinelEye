FROM node:18-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install --only=production && npm cache clean --force

COPY src ./src

EXPOSE 8081

ENV NODE_ENV=production
ENV PORT=8081

CMD ["npm", "start"]

