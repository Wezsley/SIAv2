import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { CalendarIcon, Plus, Edit2, Trash2, User, MoreHorizontal, Clock, Target, LogOut, Settings, Search } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useAuth, apiRequest } from "@/lib/auth";
import { useRealTime, ActivityIndicator, RealTimeEvents } from "@/lib/realtime";
import Inbox from "@/components/Inbox";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface Task {
  id: string;
  name: string;
  description?: string;
  projectId: number;
  assignee: string;
  assigneeId?: number;
  startDate: string;
  endDate: string;
  progress: number;
  color: string;
  category: string;
  priority: string;
  status: string;
}

interface Project {
  id: number;
  name: string;
  description?: string;
  color: string;
  taskCount: number;
  completedTasks: number;
}

interface Column {
  id: string;
  title: string;
  status: string;
  color: string;
}

const COLUMNS: Column[] = [
  { id: "not_started", title: "To Do", status: "Not Started", color: "bg-gray-100" },
  { id: "in_progress", title: "In Progress", status: "In Progress", color: "bg-blue-100" },
  { id: "review", title: "Review", status: "Review", color: "bg-yellow-100" },
  { id: "completed", title: "Done", status: "Completed", color: "bg-green-100" },
];

export default function Index() {
  const { user, logout } = useAuth();
  const { sendEvent, activeUsers } = useRealTime();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<number | "all">("all");
  const [showAddTask, setShowAddTask] = useState(false);
  const [showAddProject, setShowAddProject] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Fetch data on component mount
  useEffect(() => {
    const isDemoMode = localStorage.getItem('demo_mode') === 'true';

    if (isDemoMode) {
      // Load demo data immediately
      loadDemoData();
      setLoading(false);
    } else {
      Promise.all([
        fetchProjects(),
        fetchTasks()
      ]).finally(() => setLoading(false));
    }
  }, []);

  // Refetch tasks when project selection changes
  useEffect(() => {
    const isDemoMode = localStorage.getItem('demo_mode') === 'true';
    if (!isDemoMode && selectedProject !== "all") {
      fetchTasks();
    }
  }, [selectedProject]);

  const loadDemoData = () => {
    // Demo projects
    const demoProjects = [
      {
        id: 1,
        name: "SIA Group 7 Project",
        description: "System Integration & Architecture Project",
        color: "#3b82f6",
        taskCount: 6,
        completedTasks: 2
      },
      {
        id: 2,
        name: "Web Development",
        description: "Frontend and Backend Development",
        color: "#8b5cf6",
        taskCount: 4,
        completedTasks: 1
      }
    ];

    // Demo tasks
    const demoTasks = [
      {
        id: "1",
        name: "Project Requirements Analysis",
        description: "Analyze system requirements and create documentation",
        projectId: 1,
        assignee: "Belmonte",
        assigneeId: 1,
        startDate: "2024-01-15",
        endDate: "2024-01-22",
        progress: 100,
        color: "#3b82f6",
        category: "Planning",
        priority: "High",
        status: "Completed"
      },
      {
        id: "2",
        name: "Database Design",
        description: "Design MySQL database schema for the application",
        projectId: 1,
        assignee: "Olitres",
        assigneeId: 2,
        startDate: "2024-01-20",
        endDate: "2024-01-27",
        progress: 80,
        color: "#10b981",
        category: "Design",
        priority: "High",
        status: "In Progress"
      },
      {
        id: "3",
        name: "Frontend Development",
        description: "Create Trello-like interface with React",
        projectId: 1,
        assignee: "Delicano",
        assigneeId: 3,
        startDate: "2024-01-25",
        endDate: "2024-02-05",
        progress: 60,
        color: "#8b5cf6",
        category: "Development",
        priority: "Medium",
        status: "In Progress"
      },
      {
        id: "4",
        name: "API Integration",
        description: "Integrate backend APIs with frontend",
        projectId: 1,
        assignee: "Crismundo",
        assigneeId: 4,
        startDate: "2024-02-01",
        endDate: "2024-02-10",
        progress: 30,
        color: "#f59e0b",
        category: "Development",
        priority: "Medium",
        status: "In Progress"
      },
      {
        id: "5",
        name: "Testing & QA",
        description: "Comprehensive testing of all features",
        projectId: 1,
        assignee: "Padiz",
        assigneeId: 5,
        startDate: "2024-02-08",
        endDate: "2024-02-15",
        progress: 0,
        color: "#ef4444",
        category: "Testing",
        priority: "Critical",
        status: "Not Started"
      },
      {
        id: "6",
        name: "Documentation Review",
        description: "Final review and documentation updates",
        projectId: 1,
        assignee: "Belmonte",
        assigneeId: 1,
        startDate: "2024-02-12",
        endDate: "2024-02-18",
        progress: 0,
        color: "#06b6d4",
        category: "Documentation",
        priority: "Low",
        status: "Review"
      }
    ];

    setProjects(demoProjects);
    setTasks(demoTasks);
  };

  const fetchProjects = async () => {
    try {
      const response = await apiRequest('/api/projects');
      if (response.ok) {
        const data = await response.json();
        setProjects(data);
        
        // Create a default project if none exist
        if (data.length === 0) {
          await createDefaultProject();
        }
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    }
  };

  const createDefaultProject = async () => {
    try {
      const response = await apiRequest('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          name: `${user?.fullName}'s Board`,
          description: 'My project board',
          color: '#3b82f6'
        })
      });
      
      if (response.ok) {
        await fetchProjects();
      }
    } catch (error) {
      console.error('Failed to create default project:', error);
    }
  };

  const fetchTasks = async () => {
    try {
      const url = selectedProject === "all" 
        ? '/api/tasks' 
        : `/api/projects/${selectedProject}/tasks`;
      
      const response = await apiRequest(url);
      if (response.ok) {
        const data = await response.json();
        setTasks(data);
      }
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    }
  };

  const addTask = async (taskData: any) => {
    const isDemoMode = localStorage.getItem('demo_mode') === 'true';

    if (isDemoMode) {
      // Add task to demo data
      const newTask = {
        ...taskData,
        id: Date.now().toString(),
        projectId: selectedProject === "all" ? projects[0]?.id : selectedProject,
        status: taskData.status || 'Not Started'
      };
      setTasks([...tasks, newTask]);
      setShowAddTask(false);

      // Send real-time event
      sendEvent({
        type: 'task_created',
        data: { taskName: newTask.name },
        userId: user?.id || "1",
        userName: user?.fullName || "Unknown",
        projectId: newTask.projectId as number,
        taskId: newTask.id
      });
      return;
    }

    try {
      const response = await apiRequest('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({
          ...taskData,
          projectId: selectedProject === "all" ? projects[0]?.id : selectedProject,
          status: taskData.status || 'Not Started'
        })
      });

      if (response.ok) {
        await fetchTasks();
        setShowAddTask(false);

        // Send real-time event
        sendEvent({
          type: 'task_created',
          data: { taskName: taskData.name },
          userId: user?.id || "1",
          userName: user?.fullName || "Unknown",
          projectId: taskData.projectId,
          taskId: taskData.id
        });
      }
    } catch (error) {
      console.error('Failed to create task:', error);
    }
  };

  const updateTask = async (updatedTask: Task) => {
    const isDemoMode = localStorage.getItem('demo_mode') === 'true';

    if (isDemoMode) {
      // Update task in demo data
      setTasks(tasks.map(task => task.id === updatedTask.id ? updatedTask : task));
      setEditingTask(null);

      // Send real-time event
      sendEvent({
        type: 'task_updated',
        data: { taskName: updatedTask.name, field: 'general', newValue: 'updated' },
        userId: user?.id || "1",
        userName: user?.fullName || "Unknown",
        projectId: updatedTask.projectId,
        taskId: updatedTask.id
      });
      return;
    }

    try {
      const response = await apiRequest(`/api/tasks/${updatedTask.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: updatedTask.name,
          description: updatedTask.description,
          assigneeId: updatedTask.assigneeId,
          startDate: updatedTask.startDate,
          endDate: updatedTask.endDate,
          progress: updatedTask.progress,
          color: updatedTask.color,
          category: updatedTask.category,
          priority: updatedTask.priority,
          status: updatedTask.status
        })
      });

      if (response.ok) {
        await fetchTasks();
        setEditingTask(null);

        // Send real-time event
        sendEvent({
          type: 'task_updated',
          data: { taskName: updatedTask.name, field: 'general', newValue: 'updated' },
          userId: user?.id || "1",
          userName: user?.fullName || "Unknown",
          projectId: updatedTask.projectId,
          taskId: updatedTask.id
        });
      }
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const deleteTask = async (taskId: string) => {
    const isDemoMode = localStorage.getItem('demo_mode') === 'true';
    const taskToDelete = tasks.find(task => task.id === taskId);

    if (isDemoMode) {
      // Delete task from demo data
      setTasks(tasks.filter(task => task.id !== taskId));

      // Send real-time event
      if (taskToDelete) {
        sendEvent({
          type: 'task_deleted',
          data: { taskName: taskToDelete.name },
          userId: user?.id || "1",
          userName: user?.fullName || "Unknown",
          projectId: taskToDelete.projectId,
          taskId: taskId
        });
      }
      return;
    }

    try {
      const response = await apiRequest(`/api/tasks/${taskId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        await fetchTasks();

        // Send real-time event
        if (taskToDelete) {
          sendEvent({
            type: 'task_deleted',
            data: { taskName: taskToDelete.name },
            userId: user?.id || "1",
            userName: user?.fullName || "Unknown",
            projectId: taskToDelete.projectId,
            taskId: taskId
          });
        }
      }
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find(t => t.id === event.active.id);
    setActiveTask(task || null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) return;

    const taskId = active.id as string;
    const newColumnId = over.id as string;

    const column = COLUMNS.find(col => col.id === newColumnId);
    if (!column) return;

    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    const oldStatus = task.status;

    // Update task status
    const updatedTask = { ...task, status: column.status };
    await updateTask(updatedTask);

    // Send real-time event for status change
    if (oldStatus !== column.status) {
      sendEvent({
        type: 'task_updated',
        data: {
          taskName: task.name,
          field: 'status',
          oldValue: oldStatus,
          newValue: column.status
        },
        userId: user?.id || "1",
        userName: user?.fullName || "Unknown",
        projectId: task.projectId,
        taskId: task.id
      });
    }

    setActiveTask(null);
  };

  const getTasksForColumn = (status: string) => {
    return tasks
      .filter(task => task.status === status)
      .filter(task => {
        if (!searchQuery) return true;
        return task.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
               task.assignee.toLowerCase().includes(searchQuery.toLowerCase());
      });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "Critical": return "bg-red-100 text-red-700 border-red-200";
      case "High": return "bg-orange-100 text-orange-700 border-orange-200";
      case "Medium": return "bg-blue-100 text-blue-700 border-blue-200";
      case "Low": return "bg-green-100 text-green-700 border-green-200";
      default: return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto"></div>
          <p className="text-white/90 text-lg">Loading your board...</p>
        </div>
      </div>
    );
  }

  const isDemoMode = localStorage.getItem('demo_mode') === 'true';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 flex relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 bg-gradient-to-r from-cyber-blue/5 via-transparent to-neon-purple/5 animate-shimmer"></div>
      <div className="absolute top-0 left-0 w-96 h-96 bg-neon-blue/10 rounded-full blur-3xl animate-pulse-slow"></div>
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-cyber-purple/10 rounded-full blur-3xl animate-pulse-slow" style={{animationDelay: '1s'}}></div>
      {/* Inbox Sidebar */}
      <Inbox />

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Demo Mode Banner */}
        {isDemoMode && (
          <div className="bg-yellow-500 text-yellow-900 px-6 py-2 text-center text-sm font-medium">
            Demo Mode Active - You're testing the board without database connection
          </div>
        )}

        {/* Header */}
        <div className="bg-white/5 backdrop-blur-xl border-b border-white/10 sticky top-0 z-40 shadow-lg shadow-blue-500/10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-lg">
                  <Target className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">
                    {selectedProject === "all" ? "All Boards" : projects.find(p => p.id === selectedProject)?.name || "My Board"}
                  </h1>
                  <p className="text-blue-100 text-sm">Team workspace</p>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-white/60" />
                <Input
                  placeholder="Search cards..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64 bg-white/10 border-white/20 text-white placeholder:text-white/60 focus:bg-white/20"
                />
              </div>

              {/* Project Selector */}
              <Select value={selectedProject.toString()} onValueChange={(value) => setSelectedProject(value === "all" ? "all" : parseInt(value))}>
                <SelectTrigger className="w-48 bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Projects</SelectItem>
                  {projects.map(project => (
                    <SelectItem key={project.id} value={project.id.toString()}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Actions */}
              <Button 
                onClick={() => setShowAddProject(true)}
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white/10"
              >
                <Plus className="w-4 h-4 mr-2" />
                Board
              </Button>

              {/* Real-time Activity */}
              <ActivityIndicator />

              {/* User Menu */}
              <div className="flex items-center space-x-3">
                <Avatar className="w-8 h-8">
                  <AvatarFallback style={{ backgroundColor: user?.avatarColor }}>
                    {getInitials(user?.fullName || "U")}
                  </AvatarFallback>
                </Avatar>
                <Button
                  onClick={logout}
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white/10"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

        {/* Board */}
        <div className="p-6 flex-1">
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {COLUMNS.map((column) => (
              <DroppableColumn
                key={column.id}
                column={column}
                tasks={getTasksForColumn(column.status)}
                onAddTask={() => setShowAddTask(true)}
                onEditTask={setEditingTask}
                onDeleteTask={deleteTask}
              />
            ))}
          </div>

          <DragOverlay>
            {activeTask ? (
              <TaskCard
                task={activeTask}
                onEdit={() => {}}
                onDelete={() => {}}
                isDragging
              />
            ) : null}
          </DragOverlay>
        </DndContext>
        </div>

        {/* Add/Edit Task Dialog */}
      <TaskDialog
        isOpen={showAddTask || editingTask !== null}
        onClose={() => {
          setShowAddTask(false);
          setEditingTask(null);
        }}
        onSave={editingTask ? updateTask : addTask}
        task={editingTask}
        projects={projects}
      />

      {/* Add Project Dialog */}
      <ProjectDialog
        isOpen={showAddProject}
        onClose={() => setShowAddProject(false)}
        onSave={async (projectData) => {
          const isDemoMode = localStorage.getItem('demo_mode') === 'true';

          if (isDemoMode) {
            // Add project to demo data
            const newProject = {
              ...projectData,
              id: Date.now(),
              taskCount: 0,
              completedTasks: 0
            };
            setProjects([...projects, newProject]);
            setShowAddProject(false);
            return;
          }

          try {
            const response = await apiRequest('/api/projects', {
              method: 'POST',
              body: JSON.stringify(projectData)
            });
            if (response.ok) {
              await fetchProjects();
              setShowAddProject(false);
            }
          } catch (error) {
            console.error('Failed to create project:', error);
          }
        }}
      />

        {/* Footer */}
        <footer className="mt-auto bg-white/5 backdrop-blur-xl border-t border-white/10 shadow-lg shadow-blue-500/5">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-center">
              <p className="text-white/60 text-sm">
                Created by <span className="font-semibold text-white bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">SIA Group 7</span> • System Integration & Architecture
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

interface DroppableColumnProps {
  column: Column;
  tasks: Task[];
  onAddTask: () => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
}

function DroppableColumn({ column, tasks, onAddTask, onEditTask, onDeleteTask }: DroppableColumnProps) {
  const {
    setNodeRef,
    isOver,
  } = useSortable({
    id: column.id,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-2xl shadow-blue-500/10 min-h-[600px] transition-all duration-300 hover:shadow-blue-500/20 hover:border-white/30",
        isOver && "ring-2 ring-cyan-400 ring-offset-2 ring-offset-transparent bg-white/15 shadow-cyan-500/30"
      )}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <h3 className="font-semibold text-gray-800">{column.title}</h3>
          <Badge variant="outline" className="text-xs">
            {tasks.length}
          </Badge>
        </div>
        <Button
          onClick={onAddTask}
          variant="ghost"
          size="sm"
          className="w-8 h-8 p-0 hover:bg-gray-100"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {/* Tasks */}
      <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-3">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={() => onEditTask(task)}
              onDelete={() => onDeleteTask(task.id)}
            />
          ))}
        </div>
      </SortableContext>

      {tasks.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
          <Target className="w-12 h-12 mb-2 opacity-50" />
          <p className="text-sm">Drop cards here</p>
        </div>
      )}
    </div>
  );
}

interface TaskCardProps {
  task: Task;
  onEdit: () => void;
  onDelete: () => void;
  isDragging?: boolean;
}

function TaskCard({ task, onEdit, onDelete, isDragging = false }: TaskCardProps) {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "Critical": return "bg-red-100 text-red-700 border-red-200";
      case "High": return "bg-orange-100 text-orange-700 border-orange-200";
      case "Medium": return "bg-blue-100 text-blue-700 border-blue-200";
      case "Low": return "bg-green-100 text-green-700 border-green-200";
      default: return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isOverdue = new Date(task.endDate) < new Date() && task.status !== 'Completed';

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-white/30 cursor-pointer hover:bg-white/90 hover:border-white/50 transition-all duration-300 group shadow-lg hover:shadow-xl hover:shadow-blue-500/10",
        isDragging || isSortableDragging && "opacity-50 rotate-2 shadow-2xl shadow-cyan-500/30",
        isOverdue && "border-red-300 bg-red-50/80 shadow-red-500/10"
      )}
    >
      {/* Task Header */}
      <div className="flex items-start justify-between mb-3">
        <h4 className="font-medium text-gray-900 text-sm leading-tight flex-1 pr-2">
          {task.name}
        </h4>
        <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            variant="ghost"
            size="sm"
            className="w-6 h-6 p-0 hover:bg-gray-100"
          >
            <Edit2 className="w-3 h-3" />
          </Button>
          <Button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            variant="ghost"
            size="sm"
            className="w-6 h-6 p-0 hover:bg-red-100 text-red-500"
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {/* Task Description */}
      {task.description && (
        <p className="text-xs text-gray-600 mb-3 line-clamp-2">
          {task.description}
        </p>
      )}

      {/* Labels */}
      <div className="flex flex-wrap gap-1 mb-3">
        <Badge className={`text-xs px-2 py-1 ${getPriorityColor(task.priority)}`}>
          {task.priority}
        </Badge>
        <Badge variant="outline" className="text-xs">
          {task.category}
        </Badge>
      </div>

      {/* Progress Bar */}
      {task.progress > 0 && (
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-500">Progress</span>
            <span className="text-xs font-medium text-gray-700">{task.progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div 
              className="bg-green-500 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${task.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Task Footer */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {/* Due Date */}
          <div className={cn(
            "flex items-center space-x-1 text-xs",
            isOverdue ? "text-red-600" : "text-gray-500"
          )}>
            <Clock className="w-3 h-3" />
            <span>{format(new Date(task.endDate), "MMM d")}</span>
          </div>
        </div>

        {/* Assignee */}
        <Avatar className="w-6 h-6">
          <AvatarFallback className="text-xs bg-gray-100">
            {task.assignee.split(' ').map(n => n[0]).join('').toUpperCase()}
          </AvatarFallback>
        </Avatar>
      </div>
    </div>
  );
}

// Keep the existing TaskDialog and ProjectDialog components from the previous version
// ... (TaskDialog and ProjectDialog components remain the same)

interface TaskDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (task: any) => void;
  task?: Task | null;
  projects: Project[];
}

function TaskDialog({ isOpen, onClose, onSave, task, projects }: TaskDialogProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [assignee, setAssignee] = useState("");
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [progress, setProgress] = useState(0);
  const [color, setColor] = useState("#3b82f6");
  const [category, setCategory] = useState("Development");
  const [priority, setPriority] = useState("Medium");
  const [status, setStatus] = useState("Not Started");

  useEffect(() => {
    if (task) {
      setName(task.name);
      setDescription(task.description || "");
      setAssignee(task.assignee);
      setStartDate(new Date(task.startDate));
      setEndDate(new Date(task.endDate));
      setProgress(task.progress);
      setColor(task.color);
      setCategory(task.category);
      setPriority(task.priority);
      setStatus(task.status);
    } else {
      setName("");
      setDescription("");
      setAssignee("");
      setStartDate(undefined);
      setEndDate(undefined);
      setProgress(0);
      setColor("#3b82f6");
      setCategory("Development");
      setPriority("Medium");
      setStatus("Not Started");
    }
  }, [task]);

  const handleSave = () => {
    if (!name || !assignee || !startDate || !endDate) return;

    const taskData = {
      ...(task || {}),
      name,
      description,
      assignee,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      progress,
      color,
      category,
      priority,
      status
    };

    onSave(taskData);
  };

  const colors = [
    "#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", 
    "#ef4444", "#06b6d4", "#84cc16", "#f97316"
  ];

  const categories = ["Planning", "Design", "Development", "Testing", "Operations", "Marketing"];
  const priorities = ["Low", "Medium", "High", "Critical"];
  const statuses = ["Not Started", "In Progress", "Review", "Completed"];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-white text-slate-800 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-slate-800">
            {task ? "Edit Card" : "Add New Card"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="name" className="text-gray-700">Card Title</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter card title"
              className="bg-white border-gray-300 text-slate-800 placeholder:text-gray-400 shadow-sm"
            />
          </div>
          <div>
            <Label htmlFor="description" className="text-gray-700">Description</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter card description"
              className="bg-white border-gray-300 text-slate-800 placeholder:text-gray-400 shadow-sm"
            />
          </div>
          <div>
            <Label htmlFor="assignee" className="text-gray-700">Assignee</Label>
            <Input
              id="assignee"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              placeholder="Enter assignee name"
              className="bg-white border-gray-300 text-slate-800 placeholder:text-gray-400 shadow-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-gray-700">Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="bg-white border-gray-300 text-slate-800 shadow-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {priorities.map(pri => (
                    <SelectItem key={pri} value={pri}>{pri}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-gray-700">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="bg-white border-gray-300 text-slate-800 shadow-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statuses.map(stat => (
                    <SelectItem key={stat} value={stat}>{stat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-gray-700">Start Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal bg-white border-gray-300 text-slate-800 shadow-sm">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, "MMM d, yyyy") : "Pick date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={setStartDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <Label className="text-gray-700">Due Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal bg-white border-gray-300 text-slate-800 shadow-sm">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, "MMM d, yyyy") : "Pick date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={setEndDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <div>
            <Label htmlFor="progress" className="text-gray-700">Progress (%)</Label>
            <Input
              id="progress"
              type="number"
              min="0"
              max="100"
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="bg-white border-gray-300 text-slate-800 shadow-sm"
            />
          </div>
          <div>
            <Label className="text-gray-700">Label Color</Label>
            <div className="flex space-x-2 mt-2">
              {colors.map((c) => (
                <button
                  key={c}
                  className={cn(
                    "w-8 h-8 rounded-full border-2 transition-all",
                    color === c ? "border-gray-400 scale-110" : "border-transparent"
                  )}
                  style={{ backgroundColor: c }}
                  onClick={() => setColor(c)}
                />
              ))}
            </div>
          </div>
          <div className="flex space-x-2 pt-4">
            <Button onClick={onClose} variant="outline" className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-100">
              Cancel
            </Button>
            <Button onClick={handleSave} className="flex-1 bg-blue-600 hover:bg-blue-700">
              {task ? "Update" : "Add"} Card
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface ProjectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (project: any) => void;
}

function ProjectDialog({ isOpen, onClose, onSave }: ProjectDialogProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#3b82f6");

  const handleSave = () => {
    if (!name) return;

    onSave({ name, description, color });
    setName("");
    setDescription("");
    setColor("#3b82f6");
    onClose();
  };

  const colors = [
    "#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", 
    "#ef4444", "#06b6d4", "#84cc16", "#f97316"
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-white text-slate-800 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-slate-800">Create New Board</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="project-name" className="text-gray-700">Board Name</Label>
            <Input
              id="project-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter board name"
              className="bg-white border-gray-300 text-slate-800 placeholder:text-gray-400 shadow-sm"
            />
          </div>
          <div>
            <Label htmlFor="project-description" className="text-gray-700">Description</Label>
            <Input
              id="project-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter board description"
              className="bg-white border-gray-300 text-slate-800 placeholder:text-gray-400 shadow-sm"
            />
          </div>
          <div>
            <Label className="text-gray-700">Color</Label>
            <div className="flex space-x-2 mt-2">
              {colors.map((c) => (
                <button
                  key={c}
                  className={cn(
                    "w-8 h-8 rounded-full border-2 transition-all",
                    color === c ? "border-gray-400 scale-110" : "border-transparent"
                  )}
                  style={{ backgroundColor: c }}
                  onClick={() => setColor(c)}
                />
              ))}
            </div>
          </div>
          <div className="flex space-x-2 pt-4">
            <Button onClick={onClose} variant="outline" className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-100">
              Cancel
            </Button>
            <Button onClick={handleSave} className="flex-1 bg-blue-600 hover:bg-blue-700">
              Create Board
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
