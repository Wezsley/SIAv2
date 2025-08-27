import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Bell, 
  Search, 
  Filter, 
  MessageSquare, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  Users,
  Activity,
  Archive,
  Star,
  Clock
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, isToday, isYesterday } from "date-fns";

interface InboxItem {
  id: string;
  type: 'notification' | 'message' | 'task' | 'mention' | 'activity';
  title: string;
  content: string;
  sender?: string;
  timestamp: Date;
  isRead: boolean;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  projectId?: number;
  taskId?: string;
}

interface InboxProps {
  className?: string;
}

export default function Inbox({ className }: InboxProps) {
  const [items, setItems] = useState<InboxItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread' | 'starred'>('all');
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<string | null>(null);

  useEffect(() => {
    // Load demo inbox data
    loadDemoData();
  }, []);

  const loadDemoData = () => {
    const demoItems: InboxItem[] = [
      {
        id: "1",
        type: "task",
        title: "Task Assignment",
        content: "You have been assigned to 'Database Design' task",
        sender: "Belmonte",
        timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
        isRead: false,
        priority: "high",
        projectId: 1,
        taskId: "2"
      },
      {
        id: "2",
        type: "notification",
        title: "Deadline Approaching",
        content: "Frontend Development task is due in 2 days",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
        isRead: false,
        priority: "urgent",
        projectId: 1,
        taskId: "3"
      },
      {
        id: "3",
        type: "message",
        title: "Project Update",
        content: "Great progress on the API integration! The endpoints are working well.",
        sender: "Crismundo",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4), // 4 hours ago
        isRead: true,
        priority: "medium",
        projectId: 1
      },
      {
        id: "4",
        type: "mention",
        title: "Mentioned in comment",
        content: "Can you review the database schema design when you have time?",
        sender: "Olitres",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8), // 8 hours ago
        isRead: true,
        priority: "medium",
        projectId: 1
      },
      {
        id: "5",
        type: "activity",
        title: "Task Completed",
        content: "Project Requirements Analysis has been marked as complete",
        sender: "System",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
        isRead: true,
        priority: "low",
        projectId: 1,
        taskId: "1"
      }
    ];
    setItems(demoItems);
  };

  const getFilteredItems = () => {
    let filtered = items;

    if (filter === 'unread') {
      filtered = filtered.filter(item => !item.isRead);
    }

    if (searchQuery) {
      filtered = filtered.filter(item => 
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sender?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return filtered.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  };

  const markAsRead = (id: string) => {
    setItems(items.map(item => 
      item.id === id ? { ...item, isRead: true } : item
    ));
  };

  const markAllAsRead = () => {
    setItems(items.map(item => ({ ...item, isRead: true })));
  };

  const getItemIcon = (type: string) => {
    switch (type) {
      case 'message': return MessageSquare;
      case 'task': return CheckCircle2;
      case 'mention': return Users;
      case 'activity': return Activity;
      case 'notification': return Bell;
      default: return Bell;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-700 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'medium': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'low': return 'bg-gray-100 text-gray-700 border-gray-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const formatTimestamp = (timestamp: Date) => {
    if (isToday(timestamp)) {
      return format(timestamp, 'HH:mm');
    } else if (isYesterday(timestamp)) {
      return 'Yesterday';
    } else {
      return format(timestamp, 'MMM d');
    }
  };

  const unreadCount = items.filter(item => !item.isRead).length;

  return (
    <div className={cn("w-80 bg-white/5 backdrop-blur-xl border-r border-white/10 h-full overflow-hidden flex flex-col", className)}>
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Bell className="w-5 h-5 text-white/80" />
            <h2 className="text-lg font-semibold text-white">Inbox</h2>
            {unreadCount > 0 && (
              <Badge className="bg-red-500 text-white text-xs px-2 py-1">
                {unreadCount}
              </Badge>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              onClick={markAllAsRead}
              variant="ghost"
              size="sm"
              className="text-xs text-white/70 hover:text-white hover:bg-white/10"
            >
              Mark all read
            </Button>
          )}
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-white/60" />
          <Input
            placeholder="Search notifications..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-white/60 focus:bg-white/20"
          />
        </div>

        {/* Filters */}
        <div className="flex space-x-1">
          {[
            { key: 'all', label: 'All' },
            { key: 'unread', label: 'Unread' },
          ].map(({ key, label }) => (
            <Button
              key={key}
              onClick={() => setFilter(key as any)}
              variant="ghost"
              size="sm"
              className={cn(
                "text-xs px-3 py-1 h-8",
                filter === key 
                  ? "bg-white/20 text-white" 
                  : "text-white/70 hover:text-white hover:bg-white/10"
              )}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {/* Items List */}
      <div className="flex-1 overflow-y-auto">
        {getFilteredItems().length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-white/60">
            <Archive className="w-12 h-12 mb-2 opacity-50" />
            <p className="text-sm">No notifications</p>
          </div>
        ) : (
          <div className="space-y-1 p-2">
            {getFilteredItems().map((item) => {
              const Icon = getItemIcon(item.type);
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedItem(item.id);
                    if (!item.isRead) markAsRead(item.id);
                  }}
                  className={cn(
                    "p-3 rounded-lg cursor-pointer transition-all duration-200 group hover:bg-white/10",
                    !item.isRead && "bg-white/5",
                    selectedItem === item.id && "bg-white/15"
                  )}
                >
                  <div className="flex items-start space-x-3">
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                      item.priority === 'urgent' ? "bg-red-500/20" :
                      item.priority === 'high' ? "bg-orange-500/20" :
                      item.priority === 'medium' ? "bg-blue-500/20" : "bg-gray-500/20"
                    )}>
                      <Icon className={cn(
                        "w-4 h-4",
                        item.priority === 'urgent' ? "text-red-400" :
                        item.priority === 'high' ? "text-orange-400" :
                        item.priority === 'medium' ? "text-blue-400" : "text-gray-400"
                      )} />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className={cn(
                          "text-sm font-medium truncate",
                          !item.isRead ? "text-white" : "text-white/80"
                        )}>
                          {item.title}
                        </h4>
                        <div className="flex items-center space-x-1">
                          {!item.isRead && (
                            <div className="w-2 h-2 bg-blue-400 rounded-full flex-shrink-0" />
                          )}
                          <span className="text-xs text-white/60 flex-shrink-0">
                            {formatTimestamp(item.timestamp)}
                          </span>
                        </div>
                      </div>
                      
                      <p className="text-xs text-white/70 line-clamp-2 mb-2">
                        {item.content}
                      </p>
                      
                      <div className="flex items-center justify-between">
                        {item.sender && (
                          <div className="flex items-center space-x-1">
                            <Avatar className="w-4 h-4">
                              <AvatarFallback className="text-xs bg-white/20 text-white">
                                {item.sender.split(' ').map(n => n[0]).join('').toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs text-white/60">{item.sender}</span>
                          </div>
                        )}
                        
                        {item.priority !== 'low' && (
                          <Badge className={cn("text-xs px-1 py-0", getPriorityColor(item.priority))}>
                            {item.priority}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="p-4 border-t border-white/10">
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="text-white/70 hover:text-white hover:bg-white/10 justify-start"
          >
            <Calendar className="w-4 h-4 mr-2" />
            Schedule
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-white/70 hover:text-white hover:bg-white/10 justify-start"
          >
            <Users className="w-4 h-4 mr-2" />
            Team Chat
          </Button>
        </div>
      </div>
    </div>
  );
}
