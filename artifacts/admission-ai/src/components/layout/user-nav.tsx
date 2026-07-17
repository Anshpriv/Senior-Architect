import { useAuth } from '@/components/auth-provider';
import { useLogout } from '@workspace/api-client-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { LogOut, Settings, UserIcon } from 'lucide-react';
import { useLocation } from 'wouter';
import { Badge } from '@/components/ui/badge';

export function UserNav() {
  const { user } = useAuth();
  const logout = useLogout();
  const [, setLocation] = useLocation();

  if (!user) return null;

  const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        setLocation('/login');
      }
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 w-full justify-start pl-2 rounded-md hover:bg-sidebar-accent overflow-hidden group">
          <Avatar className="h-8 w-8 rounded-md mr-2 ring-1 ring-white/10 group-hover:ring-primary/50 transition-all">
            <AvatarFallback className="bg-primary/20 text-primary-foreground font-semibold rounded-md text-xs">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col items-start text-left overflow-hidden flex-1">
            <span className="text-sm font-medium leading-none truncate w-full text-sidebar-foreground">{user.name}</span>
            <span className="text-xs text-sidebar-foreground/60 leading-tight flex items-center mt-1">
              <span className="truncate">{user.role}</span>
            </span>
          </div>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{user.name}</p>
            <p className="text-xs leading-none text-muted-foreground">
              {user.email}
            </p>
            <div className="mt-2 pt-2 border-t flex items-center">
              <Badge variant="secondary" className="capitalize px-1.5 py-0 text-[10px]">
                {user.role}
              </Badge>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => setLocation('/settings')}>
          <Settings className="mr-2 h-4 w-4" />
          <span>Settings</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:bg-destructive focus:text-destructive-foreground">
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
