# Business Tracker

![CI](https://github.com/manojsankar17/money-tracker/actions/workflows/ci.yml/badge.svg)
![CD](https://github.com/manojsankar17/money-tracker/actions/workflows/cd.yml/badge.svg)

Full-stack app to track investment and daily earnings, with a CI/CD pipeline.

## Tech Stack
React, Node.js/Express, Database, Docker, GitHub Actions, GHCR

## Architecture
Developer -> GitHub -> CI (install, test, build) -> CD (build Docker images) -> GHCR

## Run Locally
```bash
docker compose up --build
```

## CI/CD Pipeline
- **CI:** installs dependencies, runs tests and builds the frontend on every push and pull request
- **CD:** builds backend and frontend Docker images and pushes them to GitHub Container Registry on every push to `main`

## Screenshots
(add the app and the green pipeline here)
