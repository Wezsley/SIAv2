import { RequestHandler } from "express";
import { db } from "../database/config";
import { AuthRequest } from "../middleware/auth";
import { RowDataPacket } from 'mysql2';

interface Project extends RowDataPacket {
  id: number;
  name: string;
  description: string;
  owner_id: number;
  color: string;
  created_at: string;
  updated_at: string;
  task_count: number;
  completed_tasks: number;
}

// Get all projects for the authenticated user
export const getProjects: RequestHandler = async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const [projects] = await db.execute<Project[]>(
      `SELECT 
        p.*,
        COUNT(t.id) as task_count,
        SUM(CASE WHEN t.progress = 100 THEN 1 ELSE 0 END) as completed_tasks
      FROM projects p
      LEFT JOIN tasks t ON p.id = t.project_id
      WHERE p.owner_id = ?
      GROUP BY p.id
      ORDER BY p.updated_at DESC`,
      [req.user.id]
    );

    const formattedProjects = projects.map(project => ({
      id: project.id,
      name: project.name,
      description: project.description,
      color: project.color,
      taskCount: project.task_count || 0,
      completedTasks: project.completed_tasks || 0,
      createdAt: project.created_at,
      updatedAt: project.updated_at
    }));

    res.json(formattedProjects);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get single project
export const getProject: RequestHandler = async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const projectId = req.params.id;

    const [projects] = await db.execute<Project[]>(
      `SELECT 
        p.*,
        COUNT(t.id) as task_count,
        SUM(CASE WHEN t.progress = 100 THEN 1 ELSE 0 END) as completed_tasks
      FROM projects p
      LEFT JOIN tasks t ON p.id = t.project_id
      WHERE p.id = ? AND p.owner_id = ?
      GROUP BY p.id`,
      [projectId, req.user.id]
    );

    if (projects.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const project = projects[0];
    res.json({
      id: project.id,
      name: project.name,
      description: project.description,
      color: project.color,
      taskCount: project.task_count || 0,
      completedTasks: project.completed_tasks || 0,
      createdAt: project.created_at,
      updatedAt: project.updated_at
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Create new project
export const createProject: RequestHandler = async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { name, description, color = '#3b82f6' } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const [result] = await db.execute(
      'INSERT INTO projects (name, description, owner_id, color) VALUES (?, ?, ?, ?)',
      [name, description, req.user.id, color]
    );

    res.status(201).json({
      message: 'Project created successfully',
      projectId: (result as any).insertId
    });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update project
export const updateProject: RequestHandler = async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const projectId = req.params.id;
    const { name, description, color } = req.body;

    // Verify user owns the project
    const [projects] = await db.execute<Project[]>(
      'SELECT id FROM projects WHERE id = ? AND owner_id = ?',
      [projectId, req.user.id]
    );

    if (projects.length === 0) {
      return res.status(403).json({ error: 'Project not found or access denied' });
    }

    await db.execute(
      'UPDATE projects SET name = ?, description = ?, color = ? WHERE id = ?',
      [name, description, color, projectId]
    );

    res.json({ message: 'Project updated successfully' });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Delete project
export const deleteProject: RequestHandler = async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const projectId = req.params.id;

    // Verify user owns the project
    const [projects] = await db.execute<Project[]>(
      'SELECT id FROM projects WHERE id = ? AND owner_id = ?',
      [projectId, req.user.id]
    );

    if (projects.length === 0) {
      return res.status(403).json({ error: 'Project not found or access denied' });
    }

    // Delete project (tasks will be deleted automatically due to CASCADE)
    await db.execute('DELETE FROM projects WHERE id = ?', [projectId]);

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get project team members (users who have tasks assigned in this project)
export const getProjectTeam: RequestHandler = async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const projectId = req.params.id;

    // Verify user owns the project
    const [projects] = await db.execute<Project[]>(
      'SELECT id FROM projects WHERE id = ? AND owner_id = ?',
      [projectId, req.user.id]
    );

    if (projects.length === 0) {
      return res.status(403).json({ error: 'Project not found or access denied' });
    }

    const [teamMembers] = await db.execute<any[]>(
      `SELECT DISTINCT
        u.id,
        u.username,
        u.full_name,
        u.avatar_color,
        COUNT(t.id) as assigned_tasks,
        AVG(t.progress) as avg_progress
      FROM users u
      INNER JOIN tasks t ON u.id = t.assignee_id
      WHERE t.project_id = ?
      GROUP BY u.id, u.username, u.full_name, u.avatar_color
      ORDER BY assigned_tasks DESC`,
      [projectId]
    );

    res.json(teamMembers);
  } catch (error) {
    console.error('Get project team error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
