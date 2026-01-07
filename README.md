# Payment Gateway Simulation

A full-stack payment gateway simulation with a REST API, Merchant Dashboard, and Hosted Checkout Page.

## Project Structure
- `backend/`: Node.js Express API
- `frontend/`: React Merchant Dashboard
- `checkout-page/`: React Hosted Checkout
- `docker-compose.yml`: Container orchestration

## Setup & Running

1. **Prerequisites**: Docker Desktop installed.
2. **Start Services**:
   ```bash
   docker-compose up -d --build
   ```
3. **Verify**:
   - API: [http://localhost:8000/health](http://localhost:8000/health)
   - Dashboard: [http://localhost:3000](http://localhost:3000)
   - Checkout: [http://localhost:3001](http://localhost:3001)

## Architecture
- **Backend**: Node.js, Express, PostgreSQL
- **Frontend**: React, Vite, Nginx (for serving static files in production container)
- **Database**: PostgreSQL 15

## API Documentation
See the detailed API spec in the project description.
- **Base URL**: `http://localhost:8000`
- **Auth**: `X-Api-Key`, `X-Api-Secret` headers.

## Test Credentials
- **Email**: `test@example.com`
- **API Key**: `key_test_abc123`
- **API Secret**: `secret_test_xyz789`
