import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/components/auth-provider';
import { Shield, Bell, Key, UserCircle, Users } from 'lucide-react';
import { useListUsers, getListUsersQueryKey } from '@workspace/api-client-react';

export default function Settings() {
  const { user } = useAuth();
  const { data: users, isLoading: usersLoading } = useListUsers({ query: { enabled: user?.role === 'admin', queryKey: getListUsersQueryKey() } });

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage platform configuration and users.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1 space-y-1">
          <Button variant="secondary" className="w-full justify-start font-medium">
            <UserCircle className="h-4 w-4 mr-2" /> My Profile
          </Button>
          {user?.role === 'admin' && (
            <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-foreground">
              <Users className="h-4 w-4 mr-2" /> User Management
            </Button>
          )}
          <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-foreground">
            <Bell className="h-4 w-4 mr-2" /> Notifications
          </Button>
          <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-foreground">
            <Shield className="h-4 w-4 mr-2" /> Security
          </Button>
        </div>

        <div className="lg:col-span-3 space-y-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>Update your account details and credentials.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input defaultValue={user?.name} className="bg-muted/50" />
                </div>
                <div className="space-y-2">
                  <Label>Email Address</Label>
                  <Input defaultValue={user?.email} disabled className="bg-muted/50 opacity-70" />
                  <p className="text-xs text-muted-foreground">Email cannot be changed.</p>
                </div>
              </div>
              <div className="flex justify-end">
                <Button>Save Changes</Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
              <CardDescription>Customize your application experience.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">Receive daily digest of document processing queue.</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between pt-4 border-t">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Auto-assign AI extracted data</Label>
                  <p className="text-sm text-muted-foreground">Automatically update student profile when AI confidence is high ({'>'}95%).</p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>

          {user?.role === 'admin' && (
            <Card className="border-none shadow-sm">
              <CardHeader className="flex flex-row justify-between items-center border-b pb-4">
                <div>
                  <CardTitle>Platform Users</CardTitle>
                  <CardDescription>Manage teacher and admin access.</CardDescription>
                </div>
                <Button size="sm">Add User</Button>
              </CardHeader>
              <CardContent className="p-0">
                {usersLoading ? (
                  <div className="p-6 text-center text-muted-foreground">Loading users...</div>
                ) : (
                  <div className="divide-y">
                    {users?.map(u => (
                      <div key={u.id} className="p-4 flex items-center justify-between">
                        <div>
                          <p className="font-medium">{u.name}</p>
                          <p className="text-sm text-muted-foreground">{u.email}</p>
                        </div>
                        <Badge variant={u.role === 'admin' ? 'default' : 'secondary'} className="capitalize">
                          {u.role}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
