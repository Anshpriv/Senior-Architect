import React from 'react';
import { Link, useLocation } from 'wouter';
import {
  LayoutDashboard,
  Users,
  UploadCloud,
  Cpu,
  ActivitySquare,
  Building2,
  Settings,
  Search,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Notifications } from './notifications';
import { UserNav } from './user-nav';
import { useAuth } from '../auth-provider';

const mainNavItems = [
  { title: 'Dashboard', href: '/', icon: LayoutDashboard },
  { title: 'Students', href: '/students', icon: Users },
  { title: 'Processing Queue', href: '/processing', icon: Cpu },
  { title: 'Activity Log', href: '/activity', icon: ActivitySquare },
];

const adminNavItems = [
  { title: 'Departments', href: '/departments', icon: Building2 },
  { title: 'Settings', href: '/settings', icon: Settings },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user } = useAuth();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border hidden md:flex flex-col flex-shrink-0 relative z-20 shadow-2xl">
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border bg-sidebar/50">
          <div className="flex items-center gap-2">
            <div className="bg-primary h-8 w-8 rounded-md flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg font-mono">A</span>
            </div>
            <span className="font-semibold text-lg tracking-tight">AdmissionAI</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-6 px-3 space-y-8">
          <div>
            <div className="px-3 mb-2 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">
              Overview
            </div>
            <nav className="space-y-1">
              {mainNavItems.map((item) => {
                const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
                return (
                  <Link key={item.href} href={item.href} className="block">
                    <div
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all group",
                        isActive
                          ? "bg-primary/10 text-primary-foreground"
                          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      )}
                    >
                      <item.icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-sidebar-foreground/50 group-hover:text-sidebar-accent-foreground")} />
                      {item.title}
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>

          {user?.role === 'admin' && (
            <div>
              <div className="px-3 mb-2 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">
                Administration
              </div>
              <nav className="space-y-1">
                {adminNavItems.map((item) => {
                  const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
                  return (
                    <Link key={item.href} href={item.href} className="block">
                      <div
                        className={cn(
                          "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all group",
                          isActive
                            ? "bg-primary/10 text-primary-foreground"
                            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        )}
                      >
                        <item.icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-sidebar-foreground/50 group-hover:text-sidebar-accent-foreground")} />
                        {item.title}
                      </div>
                    </Link>
                  );
                })}
              </nav>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-sidebar-border bg-sidebar/50">
          <UserNav />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-background overflow-hidden relative">
        <header className="h-16 flex items-center justify-between px-8 border-b bg-card shadow-sm z-10 flex-shrink-0">
          <div className="flex items-center flex-1">
            {/* Search - simplified for layout purposes */}
            <div className="relative w-96 hidden lg:flex">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search students, documents..."
                className="h-9 w-full rounded-md border border-input bg-background px-9 py-2 text-sm text-foreground shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
              <div className="absolute right-2.5 top-2.5 flex items-center gap-1">
                <kbd className="inline-flex h-4 items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                  <span className="text-xs">⌘</span>K
                </kbd>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <Notifications />
          </div>
        </header>

        <div className="flex-1 overflow-auto bg-slate-50/50 dark:bg-transparent">
          <div className="p-8 max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
