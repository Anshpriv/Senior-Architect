import { useListDepartments, getListDepartmentsQueryKey } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Building2, MoreHorizontal } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function Departments() {
  const { data: departments, isLoading } = useListDepartments({ query: { enabled: true, queryKey: getListDepartmentsQueryKey() } });

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Departments</h1>
          <p className="text-muted-foreground mt-1">Manage university departments and academic faculties.</p>
        </div>
        <Button className="shadow-sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Department
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="border-none shadow-sm h-[140px]">
              <CardContent className="p-6 flex flex-col justify-between h-full">
                <div className="space-y-2">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <Skeleton className="h-4 w-20 ml-auto" />
              </CardContent>
            </Card>
          ))
        ) : !departments || departments.length === 0 ? (
          <div className="col-span-full p-12 text-center text-muted-foreground bg-card rounded-xl border border-dashed">
            <Building2 className="h-10 w-10 mx-auto mb-4 text-muted-foreground/30" />
            <p>No departments configured.</p>
            <Button variant="link" className="mt-2">Create the first one</Button>
          </div>
        ) : (
          departments.map((dept) => (
            <Card key={dept.id} className="border-none shadow-sm hover:shadow-md transition-shadow group relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2.5 bg-primary/10 rounded-xl text-primary">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2 -mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-tight truncate" title={dept.name}>{dept.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1 font-mono">{dept.code}</p>
                </div>
                <div className="mt-6 pt-4 border-t flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Enrolled Students</span>
                  <span className="font-semibold text-foreground bg-secondary px-2.5 py-0.5 rounded-full">
                    {dept.studentCount || 0}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
