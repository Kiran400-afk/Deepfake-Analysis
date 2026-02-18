FROM python:3.10-alpine
WORKDIR /app
COPY backend/server.py /app/backend/server.py
COPY index.html /app/index.html
COPY app.js /app/app.js
COPY styles.css /app/styles.css
COPY public /app/public
EXPOSE 8000
CMD ["python", "backend/server.py"]
