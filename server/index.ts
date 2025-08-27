import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { testConnection, initializeDatabase } from "./database/config";
import { verifyToken, optionalAuth } from "./middleware/auth";

// Auth routes
import { register, login, getProfile, updateProfile } from "./routes/auth";

// Project routes
import {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  getProjectTeam
} from "./routes/projects";

// Task routes
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  getTaskAnalytics
} from "./routes/tasks";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Initialize database on server start
  initializeDatabase().then(() => {
    console.log('🚀 Database initialized successfully!');
  }).catch((error) => {
    console.error('❌ Failed to initialize database:', error);
  });

  // Test database connection
  testConnection();

  // Basic health check
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "Server is running!";
    res.json({ message: ping });
  });

  // Demo route (legacy)
  app.get("/api/demo", handleDemo);

  // Authentication routes
  app.post("/api/auth/register", register);
  app.post("/api/auth/login", login);
  app.get("/api/auth/profile", verifyToken, getProfile);
  app.put("/api/auth/profile", verifyToken, updateProfile);

  // Project routes
  app.get("/api/projects", verifyToken, getProjects);
  app.get("/api/projects/:id", verifyToken, getProject);
  app.post("/api/projects", verifyToken, createProject);
  app.put("/api/projects/:id", verifyToken, updateProject);
  app.delete("/api/projects/:id", verifyToken, deleteProject);
  app.get("/api/projects/:id/team", verifyToken, getProjectTeam);

  // Task routes
  app.get("/api/tasks", verifyToken, getTasks);
  app.get("/api/projects/:projectId/tasks", verifyToken, getTasks);
  app.post("/api/tasks", verifyToken, createTask);
  app.put("/api/tasks/:id", verifyToken, updateTask);
  app.delete("/api/tasks/:id", verifyToken, deleteTask);
  app.get("/api/analytics/tasks", verifyToken, getTaskAnalytics);

  return app;
}
