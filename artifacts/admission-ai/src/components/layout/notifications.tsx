import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useListNotifications, useMarkAllNotificationsRead, getListNotificationsQueryKey } from '@workspace/api-client-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatDistanceToNow } from 'date-fns';
import { Link } from 'wouter';
import { Badge } from '@/components/ui/badge';

export function Notifications() {
  const { data: notificationsData } = useListNotifications({}, { query: { enabled: true, queryKey: getListNotificationsQueryKey({}) } });
  const markAllRead = useMarkAllNotificationsRead();
  
  const notifications = notificationsData || [];
  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative text-sidebar-foreground hover:bg-sidebar-accent">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex justify-between items-center">
          <span>Notifications</span>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-8 px-2"
              onClick={() => markAllRead.mutate()}
            >
              Mark all as read
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <ScrollArea className="h-[300px]">
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No notifications
            </div>
          ) : (
            notifications.map((notification) => (
              <DropdownMenuItem key={notification.id} className="p-4 flex flex-col items-start gap-1 cursor-default">
                <div className="flex items-center gap-2 w-full">
                  <span className={`h-2 w-2 rounded-full flex-shrink-0 ${
                    notification.type === 'success' ? 'bg-emerald-500' :
                    notification.type === 'error' ? 'bg-destructive' :
                    notification.type === 'warning' ? 'bg-amber-500' :
                    'bg-primary'
                  }`} />
                  <span className="font-medium text-sm line-clamp-1">{notification.title}</span>
                  {!notification.isRead && (
                    <Badge variant="secondary" className="ml-auto text-[10px] px-1 h-4">New</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                  {notification.message}
                </p>
                <div className="text-[10px] text-muted-foreground mt-2">
                  {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                </div>
                {notification.studentId && (
                  <Link href={`/students/${notification.studentId}`} className="text-xs text-primary font-medium mt-2 hover:underline">
                    View Student
                  </Link>
                )}
              </DropdownMenuItem>
            ))
          )}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
