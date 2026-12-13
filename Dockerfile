FROM node:22-alpine
 
WORKDIR /app
 
COPY package*.json ./
RUN npm install --omit=dev
 
COPY . .
 
EXPOSE 3003
 
CMD ["node", "--max-http-header-size=65536", "src/index.js"]
 
