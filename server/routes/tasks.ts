import { RequestHandler } from "express";
import { db } from "../database/config";
import { AuthRequest } from "../middleware/auth";
import { RowDataPacket } from 'mysql2';

interface Task extends RowDataPacket {
  id: number;
  name: string;
  description: string;
  project_id: number;
  assignee_id: number;
  assignee_name: string;
  start_date: string;
  end_date: string;
  progress: number;
  color: string;
  category: string;
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface Project extends RowDataPacket {
  id: number;
  name: string;
  description: string;
  owner_id: number;
  color: string;
}

// Get all tasks for a project
export const getTasks: RequestHandler = async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const projectId = req.params.projectId || req.query.projectId;

    let query = `
      SELECT 
        t.*,
        u.full_name as assignee_name,
        u.avatar_color as assignee_color
      FROM tasks t
      LEFT JOIN users u ON t.assignee_id = u.id
    `;
    let params: any[] = [];

    if (projectId) {
      query += ' WHERE t.project_id = ?';
      params.push(projectId);
    } else {
      // Get all tasks for projects owned by the user
      query += `
        INNER JOIN projects p ON t.project_id = p.id
        WHERE p.owner_id = ?
      `;
      params.push(req.user.id);
    }

    query += ' ORDER BY t.start_date ASC';

    const [tasks] = await db.execute<Task[]>(query, params);

    const formattedTasks = tasks.map(task => ({
      id: task.id.toString(),
      name: task.name,
      description: task.description,
      projectId: task.project_id,
      assignee: task.assignee_name || 'Unassigned',
      assigneeId: task.assignee_id,
      startDate: task.start_date,
      endDate: task.end_date,
      progress: task.progress,
      color: task.color,
      category: task.category,
      priority: task.priority,
      status: task.status,
      createdAt: task.created_at,
      updatedAt: task.updated_at
    }));

    res.json(formattedTasks);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Create new task
export const createTask: RequestHandler = async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const {
      name,
      description,
      projectId,
      assigneeId,
      startDate,
      endDate,
      progress = 0,
      color = '#3b82f6',
      category = 'Development',
      priority = 'Medium'
    } = req.body;

    if (!name || !projectId || !startDate || !endDate) {
      return res.status(400).json({ error: 'Name, project, start date, and end date are required' });
    }

    // Verify user owns the project
    const [projects] = await db.execute<Project[]>(
      'SELECT id FROM projects WHERE id = ? AND owner_id = ?',
      [projectId, req.user.id]
    );

    if (projects.length === 0) {
      return res.status(403).json({ error: 'Project not found or access denied' });
    }

    const [result] = await db.execute(
      `INSERT INTO tasks 
       (name, description, project_id, assignee_id, start_date, end_date, progress, color, category, priority) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, description, projectId, assigneeId, startDate, endDate, progress, color, category, priority]
    );

    res.status(201).json({
      message: 'Task created successfully',
      taskId: (result as any).insertId
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update task
export const updateTask: RequestHandler = async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const taskId = req.params.id;
    const {
      name,
      description,
      assigneeId,
      startDate,
      endDate,
      progress,
      color,
      category,
      priority,
      status
    } = req.body;

    // Verify user owns the project that contains this task
    const [tasks] = await db.execute<Task[]>(
      `SELECT t.id FROM tasks t
       INNER JOIN projects p ON t.project_id = p.id
       WHERE t.id = ? AND p.owner_id = ?`,
      [taskId, req.user.id]
    );

    if (tasks.length === 0) {
      return res.status(403).json({ error: 'Task not found or access denied' });
    }

    await db.execute(
      `UPDATE tasks SET 
       name = ?, description = ?, assignee_id = ?, start_date = ?, end_date = ?, 
       progress = ?, color = ?, category = ?, priority = ?, status = ?
       WHERE id = ?`,
      [name, description, assigneeId, startDate, endDate, progress, color, category, priority, status, taskId]
    );

    res.json({ message: 'Task updated successfully' });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Delete task
export const deleteTask: RequestHandler = async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const taskId = req.params.id;

    // Verify user owns the project that contains this task
    const [tasks] = await db.execute<Task[]>(
      `SELECT t.id FROM tasks t
       INNER JOIN projects p ON t.project_id = p.id
       WHERE t.id = ? AND p.owner_id = ?`,
      [taskId, req.user.id]
    );

    if (tasks.length === 0) {
      return res.status(403).json({ error: 'Task not found or access denied' });
    }

    await db.execute('DELETE FROM tasks WHERE id = ?', [taskId]);

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get task analytics
export const getTaskAnalytics: RequestHandler = async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Get task statistics
    const [stats] = await db.execute<any[]>(
      `SELECT 
        COUNT(*) as total_tasks,
        SUM(CASE WHEN progress = 100 THEN 1 ELSE 0 END) as completed_tasks,
        SUM(CASE WHEN progress > 0 AND progress < 100 THEN 1 ELSE 0 END) as in_progress_tasks,
        SUM(CASE WHEN progress = 0 THEN 1 ELSE 0 END) as not_started_tasks,
        AVG(progress) as avg_progress
      FROM tasks t
      INNER JOIN projects p ON t.project_id = p.id
      WHERE p.owner_id = ?`,
      [req.user.id]
    );

    // Get tasks by category
    const [categoryStats] = await db.execute<any[]>(
      `SELECT 
        category,
        COUNT(*) as task_count,
        AVG(progress) as avg_progress
      FROM tasks t
      INNER JOIN projects p ON t.project_id = p.id
      WHERE p.owner_id = ?
      GROUP BY category`,
      [req.user.id]
    );

    // Get upcoming deadlines (tasks ending in next 7 days)
    const [upcomingDeadlines] = await db.execute<any[]>(
      `SELECT 
        t.name,
        t.end_date,
        t.progress,
        p.name as project_name
      FROM tasks t
      INNER JOIN projects p ON t.project_id = p.id
      WHERE p.owner_id = ? 
      AND t.end_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)
      AND t.progress < 100
      ORDER BY t.end_date ASC`,
      [req.user.id]
    );

    res.json({
      overview: stats[0],
      categoryBreakdown: categoryStats,
      upcomingDeadlines
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
