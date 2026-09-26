# Full-Stack Docker Learning App

A contact form served by Node.js and Express. Express forwards each submission to a Flask API over the private Docker Compose network.

## Architecture

```text
Browser -> Express frontend (:3000) -> Flask API (:5000)
```

The browser only talks to Express. Inside Compose, the frontend reaches Flask at `http://backend:5000`; `backend` is the Compose service name. Flask validates the required name, email, and message fields and returns JSON. The health endpoint is available at `/api/health`.

## Run locally with Docker

Prerequisite: Docker Desktop with Docker Compose v2.

```sh
docker compose up --build
```

Open <http://localhost:3000> and submit the form. The Flask health endpoint is available at <http://localhost:5000/api/health>. Stop the services with `Ctrl+C`, or run `docker compose down` in another terminal.

To verify the API directly:

```sh
curl http://localhost:5000/api/health
curl -X POST http://localhost:5000/api/submit \
	-H 'Content-Type: application/json' \
	-d '{"name":"Naushad","email":"naushad@example.com","message":"Hello Docker"}'
```

## Build and publish images

Log in to Docker Hub first with `docker login`, then set your Docker Hub username and publish both services:

```sh
export DOCKERHUB_USERNAME=your-dockerhub-username
docker compose build
docker compose push
```

This publishes `your-dockerhub-username/dockerlearning-frontend:latest` and `your-dockerhub-username/dockerlearning-backend:latest`. To run published images without building locally, use `docker compose pull` followed by `docker compose up -d`.

## GitHub

This project is intended for the `Naushad346/dockerLearning` repository. To publish local changes:

```sh
git add .
git commit -m "Containerize full stack application"
git push origin main
```

## Project layout

```text
backend/
	app.py
	requirements.txt
	Dockerfile
frontend/
	public/index.html
	server.js
	package.json
	Dockerfile
docker-compose.yml
.dockerignore
.gitignore
```

The ignore rules exclude dependencies, Python caches and virtual environments, editor settings, local environment files, and macOS metadata. No submission data is persisted; the API validates and returns each form submission.