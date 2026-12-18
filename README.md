
# TaskFlow – Personal To-Do App

A full-stack task manager built with React, Node.js, Express and MongoDB.

## Features
- Register, login and logout using JWT authentication
- Create, view, edit and delete personal tasks
- Task title, description, priority and due date
- Mark tasks as completed or pending
- Dashboard counts for pending, completed and overdue tasks
- Search and status/priority filters
- Profile view and change password
- Backend ownership checks: users can only access their own tasks

## Requirements
- Node.js 18+
- MongoDB local installation or a MongoDB Atlas database

## Setup

### 1. Configure the backend
Open `server/.env.example`, copy it to `server/.env`, then set:
- `MONGODB_URI` to your MongoDB connection string
- `JWT_SECRET` to a long random secret
- `PORT=5000`

### 2. Install dependencies
From the project root:
```bash
npm run install-all
```

### 3. Start the backend
```bash
npm run server
```
The API runs at `http://localhost:5000`.

### 4. Start the frontend
Open another terminal in the project root:
```bash
npm run client
```
Open the Vite URL shown in the terminal (usually `http://localhost:5173`).

## API overview
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PUT /api/auth/change-password`
- `GET /api/tasks`
- `POST /api/tasks`
- `PUT /api/tasks/:id`
- `DELETE /api/tasks/:id`
- `PATCH /api/tasks/:id/toggle`
- `GET /api/health`

All task routes require `Authorization: Bearer <token>`. The server scopes task queries to the authenticated user's ID.

## Before submission
1. Run and test registration, login, task CRUD, filters and password change.
2. Add your own screenshots to the README.
3. Push the source code to your GitHub repository.
4. Never upload `.env` or real secrets to GitHub.
5. Add your name and project details only after verifying everything works.

This is a learning starter project. Test it locally and understand the code before submitting it.
