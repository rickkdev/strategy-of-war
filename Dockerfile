FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY *.js ./
COPY race ./race
COPY server ./server
ENV PORT=8081 HOST=0.0.0.0
EXPOSE 8081
CMD ["node", "server/index.js"]
