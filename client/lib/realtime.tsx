import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';

interface RealTimeEvent {
  id: string;
  type: 'task_updated' | 'task_created' | 'task_deleted' | 'user_joined' | 'user_left' | 'comment_added' | 'board_updated';
  data: any;
  userId: string;
  userName: string;
  timestamp: Date;
  projectId?: number;
  taskId?: string;
}

interface ActiveUser {
  id: string;
  name: string;
  avatarColor: string;
  lastActivity: Date;
  currentTask?: string;
}

interface RealTimeContextType {
  events: RealTimeEvent[];
  activeUsers: ActiveUser[];
  isConnected: boolean;
  sendEvent: (event: Omit<RealTimeEvent, 'id' | 'timestamp'>) => void;
  clearEvents: () => void;
}

const RealTimeContext = createContext<RealTimeContextType | undefined>(undefined);

interface RealTimeProviderProps {
  children: ReactNode;
}

export function RealTimeProvider({ children }: RealTimeProviderProps) {
  const [events, setEvents] = useState<RealTimeEvent[]>([]);
  const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Simulate connection
    const connectTimeout = setTimeout(() => {
      setIsConnected(true);
      
      // Add initial active users (demo team members)
      const demoUsers: ActiveUser[] = [
        {
          id: "1",
          name: "Belmonte",
          avatarColor: "#3b82f6",
          lastActivity: new Date(),
          currentTask: "2"
        },
        {
          id: "2",
          name: "Olitres",
          avatarColor: "#8b5cf6",
          lastActivity: new Date(Date.now() - 1000 * 60 * 5), // 5 minutes ago
          currentTask: "2"
        },
        {
          id: "3",
          name: "Delicano",
          avatarColor: "#10b981",
          lastActivity: new Date(Date.now() - 1000 * 60 * 2), // 2 minutes ago
          currentTask: "3"
        },
        {
          id: "4",
          name: "Crismundo",
          avatarColor: "#f59e0b",
          lastActivity: new Date(Date.now() - 1000 * 60 * 10), // 10 minutes ago
          currentTask: "4"
        },
        {
          id: "5",
          name: "Padiz",
          avatarColor: "#ef4444",
          lastActivity: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
        }
      ];
      
      setActiveUsers(demoUsers);
    }, 1000);

    // Simulate periodic real-time events
    const eventInterval = setInterval(() => {
      if (Math.random() > 0.7) { // 30% chance of event every 10 seconds
        generateRandomEvent();
      }
    }, 10000);

    // Update user activity periodically
    const activityInterval = setInterval(() => {
      setActiveUsers(users => 
        users.map(user => ({
          ...user,
          lastActivity: Math.random() > 0.8 ? new Date() : user.lastActivity
        }))
      );
    }, 30000);

    return () => {
      clearTimeout(connectTimeout);
      clearInterval(eventInterval);
      clearInterval(activityInterval);
    };
  }, []);

  const generateRandomEvent = () => {
    const eventTypes: RealTimeEvent['type'][] = [
      'task_updated', 'comment_added', 'user_joined', 'task_created'
    ];
    
    const users = ['Belmonte', 'Olitres', 'Delicano', 'Crismundo', 'Padiz'];
    const taskNames = [
      'Database Design', 'Frontend Development', 'API Integration', 
      'Testing & QA', 'Documentation Review', 'Code Review'
    ];
    
    const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
    const userName = users[Math.floor(Math.random() * users.length)];
    const taskName = taskNames[Math.floor(Math.random() * taskNames.length)];
    
    let eventData: any = {};
    
    switch (eventType) {
      case 'task_updated':
        eventData = {
          taskName,
          field: Math.random() > 0.5 ? 'progress' : 'status',
          oldValue: '50%',
          newValue: '75%'
        };
        break;
      case 'comment_added':
        eventData = {
          taskName,
          comment: 'Great progress on this task!'
        };
        break;
      case 'user_joined':
        eventData = {
          projectName: 'SIA Group 7 Project'
        };
        break;
      case 'task_created':
        eventData = {
          taskName: `New ${taskName} Task`
        };
        break;
    }

    const newEvent: RealTimeEvent = {
      id: Date.now().toString(),
      type: eventType,
      data: eventData,
      userId: Math.floor(Math.random() * 5 + 1).toString(),
      userName,
      timestamp: new Date(),
      projectId: 1
    };

    setEvents(prev => [newEvent, ...prev.slice(0, 49)]); // Keep last 50 events
  };

  const sendEvent = (event: Omit<RealTimeEvent, 'id' | 'timestamp'>) => {
    const newEvent: RealTimeEvent = {
      ...event,
      id: Date.now().toString(),
      timestamp: new Date()
    };
    
    setEvents(prev => [newEvent, ...prev.slice(0, 49)]);
  };

  const clearEvents = () => {
    setEvents([]);
  };

  return (
    <RealTimeContext.Provider 
      value={{ 
        events, 
        activeUsers, 
        isConnected, 
        sendEvent, 
        clearEvents 
      }}
    >
      {children}
    </RealTimeContext.Provider>
  );
}

export function useRealTime() {
  const context = useContext(RealTimeContext);
  if (context === undefined) {
    throw new Error('useRealTime must be used within a RealTimeProvider');
  }
  return context;
}

// Real-time activity indicator component
export function ActivityIndicator() {
  const { isConnected, activeUsers } = useRealTime();

  if (!isConnected) {
    return (
      <div className="flex items-center space-x-2 text-white/60">
        <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
        <span className="text-xs">Connecting...</span>
      </div>
    );
  }

  const onlineCount = activeUsers.filter(
    user => Date.now() - user.lastActivity.getTime() < 5 * 60 * 1000 // Active within 5 minutes
  ).length;

  return (
    <div className="flex items-center space-x-2 text-white/80">
      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
      <span className="text-xs">{onlineCount} online</span>
    </div>
  );
}

// Real-time events list component  
export function RealTimeEvents({ limit = 5 }: { limit?: number }) {
  const { events } = useRealTime();

  const getEventIcon = (type: RealTimeEvent['type']) => {
    switch (type) {
      case 'task_updated': return '📝';
      case 'task_created': return '✨';
      case 'task_deleted': return '🗑️';
      case 'user_joined': return '👋';
      case 'user_left': return '👋';
      case 'comment_added': return '💬';
      case 'board_updated': return '📋';
      default: return '🔔';
    }
  };

  const getEventText = (event: RealTimeEvent) => {
    switch (event.type) {
      case 'task_updated':
        return `${event.userName} updated ${event.data.taskName}`;
      case 'task_created':
        return `${event.userName} created ${event.data.taskName}`;
      case 'task_deleted':
        return `${event.userName} deleted a task`;
      case 'user_joined':
        return `${event.userName} joined the project`;
      case 'user_left':
        return `${event.userName} left the project`;
      case 'comment_added':
        return `${event.userName} commented on ${event.data.taskName}`;
      case 'board_updated':
        return `${event.userName} updated the board`;
      default:
        return `${event.userName} performed an action`;
    }
  };

  const formatTime = (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return timestamp.toLocaleDateString();
  };

  return (
    <div className="space-y-2">
      {events.slice(0, limit).map((event) => (
        <div key={event.id} className="flex items-start space-x-2 text-xs text-white/70">
          <span className="text-white/50">{formatTime(event.timestamp)}</span>
          <span className="flex-1">{getEventText(event)}</span>
        </div>
      ))}
      {events.length === 0 && (
        <div className="text-xs text-white/50 text-center py-2">
          No recent activity
        </div>
      )}
    </div>
  );
}
