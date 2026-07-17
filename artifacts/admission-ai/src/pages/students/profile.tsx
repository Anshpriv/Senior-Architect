import { useState } from 'react';
import { useGetStudent, useUpdateStudentStatus, getGetStudentQueryKey } from '@workspace/api-client-react';
import { useParams, useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Edit, UploadCloud, Download, Archive, UserCircle, FileText, ActivitySquare, MessageSquare, AlertCircle, CheckCircle2, FileJson, Cpu } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

export default function StudentProfile() {
  const { id } = useParams<{ id: string }>();
  const studentId = parseInt(id);
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("personal");
  const queryClient = useQueryClient();

  const { data: profile, isLoading: studentLoading } = useGetStudent(studentId, { query: { enabled: !!studentId, queryKey: getGetStudentQueryKey(studentId) } });
  
  const student = profile?.student;
  const documents = profile?.documents;
  const activity = profile?.recentActivity;
  const docsLoading = studentLoading;
  const activityLoading = studentLoading;
  
  const updateStatus = useUpdateStudentStatus();

  const handleStatusChange = (status: 'verified' | 'rejected' | 'incomplete') => {
    updateStatus.mutate({ id: studentId, data: { status } }, {
      onSuccess: () => {
        toast.success(`Student status marked as ${status}`);
        queryClient.invalidateQueries({ queryKey: getGetStudentQueryKey(studentId) });
      }
    });
  };

  if (studentLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (!student) {
    return <div className="p-8 text-center text-muted-foreground">Student not found</div>;
  }

  const progressPercentage = student.documentCount ? Math.round(((student.verifiedDocumentCount || 0) / student.documentCount) * 100) : 0;

  return (
    <div className="space-y-6 pb-12">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => setLocation('/students')} className="-ml-2 text-muted-foreground">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to List
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="hidden sm:flex" onClick={() => setLocation(`/students/${studentId}/edit`)}>
            <Edit className="h-4 w-4 mr-2" /> Edit
          </Button>
          <Button variant="outline" size="sm" className="hidden sm:flex" onClick={() => window.open(`/api/export/excel?studentId=${studentId}`)}>
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <Button size="sm" onClick={() => setLocation(`/students/${studentId}/upload`)}>
            <UploadCloud className="h-4 w-4 mr-2" /> Upload Docs
          </Button>
        </div>
      </div>

      {/* Profile Card */}
      <Card className="border-none shadow-sm overflow-hidden bg-card">
        <div className="h-24 bg-gradient-to-r from-primary/20 via-primary/5 to-transparent border-b" />
        <CardContent className="p-6 sm:p-8 -mt-12 relative z-10">
          <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-end">
            <div className="h-24 w-24 rounded-xl border-4 border-card bg-muted flex items-center justify-center text-3xl font-bold text-muted-foreground shadow-sm">
              {student.photoUrl ? (
                <img src={student.photoUrl} alt={student.name} className="h-full w-full rounded-lg object-cover" />
              ) : (
                student.name.substring(0, 2).toUpperCase()
              )}
            </div>
            <div className="flex-1 space-y-1 pb-1">
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight">{student.name}</h1>
                <Badge variant={
                  student.status === 'verified' ? 'default' :
                  student.status === 'rejected' ? 'destructive' :
                  student.status === 'incomplete' ? 'outline' : 'secondary'
                } className={student.status === 'verified' ? 'bg-emerald-500 hover:bg-emerald-600' : ''}>
                  {student.status.toUpperCase()}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                <span className="flex items-center"><UserCircle className="h-3.5 w-3.5 mr-1" /> ID: {student.id}</span>
                {student.faculty && <span>• {student.faculty}</span>}
                {student.email && <span>• {student.email}</span>}
                {student.phone && <span>• {student.phone}</span>}
              </div>
            </div>
            
            {/* Quick Stats */}
            <div className="w-full sm:w-64 bg-muted/30 p-4 rounded-xl space-y-3">
              <div className="flex justify-between text-sm font-medium">
                <span>Verification Progress</span>
                <span className="text-primary">{progressPercentage}%</span>
              </div>
              <Progress value={progressPercentage} className="h-2" />
              <div className="text-xs text-muted-foreground flex justify-between">
                <span>{student.verifiedDocumentCount || 0} Verified</span>
                <span>{student.documentCount || 0} Total</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full justify-start border-b rounded-none p-0 h-auto bg-transparent mb-6 overflow-x-auto overflow-y-hidden">
          <TabsTrigger value="personal" className="data-[state=active]:border-primary data-[state=active]:bg-transparent border-b-2 border-transparent rounded-none px-6 py-3 whitespace-nowrap">Personal Details</TabsTrigger>
          <TabsTrigger value="academic" className="data-[state=active]:border-primary data-[state=active]:bg-transparent border-b-2 border-transparent rounded-none px-6 py-3 whitespace-nowrap">Academic Details</TabsTrigger>
          <TabsTrigger value="documents" className="data-[state=active]:border-primary data-[state=active]:bg-transparent border-b-2 border-transparent rounded-none px-6 py-3 whitespace-nowrap flex items-center gap-2">
            Documents
            <Badge variant="secondary" className="px-1.5 py-0 text-[10px] rounded-sm">{student.documentCount || 0}</Badge>
          </TabsTrigger>
          <TabsTrigger value="ai-data" className="data-[state=active]:border-primary data-[state=active]:bg-transparent border-b-2 border-transparent rounded-none px-6 py-3 whitespace-nowrap">AI Extraction</TabsTrigger>
          <TabsTrigger value="activity" className="data-[state=active]:border-primary data-[state=active]:bg-transparent border-b-2 border-transparent rounded-none px-6 py-3 whitespace-nowrap">Activity Log</TabsTrigger>
        </TabsList>

        <TabsContent value="personal" className="mt-0">
          <Card className="border-none shadow-sm">
            <CardHeader className="border-b">
              <CardTitle className="text-lg">Personal Information</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border">
                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="text-muted-foreground">Full Name</div>
                    <div className="col-span-2 font-medium">{student.name}</div>
                    
                    <div className="text-muted-foreground">Mother's Name</div>
                    <div className="col-span-2 font-medium">{student.motherName || '-'}</div>
                    
                    <div className="text-muted-foreground">Gender</div>
                    <div className="col-span-2 font-medium">{student.gender || '-'}</div>
                    
                    <div className="text-muted-foreground">Date of Birth</div>
                    <div className="col-span-2 font-medium">{student.dateOfBirth ? format(new Date(student.dateOfBirth), 'dd MMM yyyy') : '-'}</div>
                    
                    <div className="text-muted-foreground">Category/Caste</div>
                    <div className="col-span-2 font-medium">
                      {student.category || '-'} {student.caste ? `(${student.caste})` : ''}
                    </div>
                  </div>
                </div>
                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="text-muted-foreground">Email</div>
                    <div className="col-span-2 font-medium">{student.email || '-'}</div>
                    
                    <div className="text-muted-foreground">Phone</div>
                    <div className="col-span-2 font-medium">{student.phone || '-'}</div>
                    
                    <div className="text-muted-foreground">Parent Phone</div>
                    <div className="col-span-2 font-medium">{student.parentPhone || '-'}</div>
                    
                    <div className="text-muted-foreground">Registered On</div>
                    <div className="col-span-2 font-medium">{format(new Date(student.createdAt), 'dd MMM yyyy, HH:mm')}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="academic" className="mt-0">
          <Card className="border-none shadow-sm">
            <CardHeader className="border-b">
              <CardTitle className="text-lg">Academic Records</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* SSC */}
                <div className="space-y-3">
                  <div className="flex justify-between items-end">
                    <div className="font-medium">10th (SSC)</div>
                    <div className="text-2xl font-bold">{student.sscScore ? `${student.sscScore}%` : '-'}</div>
                  </div>
                  <Progress value={student.sscScore || 0} className="h-2" />
                </div>
                
                {/* HSC */}
                <div className="space-y-3">
                  <div className="flex justify-between items-end">
                    <div className="font-medium">12th (HSC)</div>
                    <div className="text-2xl font-bold">{student.hscScore ? `${student.hscScore}%` : '-'}</div>
                  </div>
                  <Progress value={student.hscScore || 0} className="h-2 bg-muted [&>div]:bg-sky-500" />
                </div>
                
                {/* Graduation */}
                <div className="space-y-3">
                  <div className="flex justify-between items-end">
                    <div className="font-medium">Graduation</div>
                    <div className="text-2xl font-bold">{student.graduationScore ? `${student.graduationScore}%` : '-'}</div>
                  </div>
                  <Progress value={student.graduationScore || 0} className="h-2 bg-muted [&>div]:bg-emerald-500" />
                </div>
              </div>

              <div className="mt-8 pt-8 border-t grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <div className="text-sm text-muted-foreground mb-1">CET Appeared</div>
                  <div className="font-medium">{student.cetAppeared ? 'Yes' : 'No'}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">CET Score</div>
                  <div className="font-medium">{student.cetScore || '-'}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">ABC ID</div>
                  <div className="font-medium">{student.abcId || '-'}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Registration</div>
                  <div className="font-medium">{student.registration || '-'}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents" className="mt-0 space-y-4">
          <div className="flex justify-between items-center bg-card p-4 rounded-xl shadow-sm border border-transparent">
            <div>
              <h3 className="font-semibold">Document Status</h3>
              <p className="text-sm text-muted-foreground">Review and verify uploaded documents</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => handleStatusChange('rejected')}>Reject All</Button>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => handleStatusChange('verified')}>Verify Student</Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {docsLoading ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-48 w-full rounded-xl" />)
            ) : !documents || documents.length === 0 ? (
              <div className="col-span-full p-12 text-center bg-card rounded-xl border border-dashed">
                <FileText className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                <h3 className="text-lg font-medium text-foreground">No documents uploaded</h3>
                <p className="text-sm text-muted-foreground mb-4">Upload student documents to start processing.</p>
                <Button onClick={() => setLocation(`/students/${studentId}/upload`)}>Upload Documents</Button>
              </div>
            ) : (
              documents.map((doc) => (
                <Card key={doc.id} className="overflow-hidden border-none shadow-sm hover:shadow-md transition-all group">
                  <div className="h-32 bg-muted relative">
                    {doc.thumbnailUrl ? (
                      <img src={doc.thumbnailUrl} alt={doc.fileName} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground/50">
                        <FileText className="h-12 w-12" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <Button size="sm" variant="secondary">View</Button>
                    </div>
                    <div className="absolute top-2 right-2">
                      <Badge variant={doc.status === 'verified' ? 'default' : 'secondary'} className={doc.status === 'verified' ? 'bg-emerald-500 shadow-md' : 'shadow-md backdrop-blur-md bg-white/80 dark:bg-black/50'}>
                        {doc.status}
                      </Badge>
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <h4 className="font-semibold text-sm truncate" title={doc.documentType}>{doc.documentType}</h4>
                    <p className="text-xs text-muted-foreground truncate mt-1">{doc.fileName}</p>
                    
                    <div className="mt-4 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        {doc.confidenceScore ? (
                          <><Cpu className="h-3.5 w-3.5 text-primary" /> {(doc.confidenceScore * 100).toFixed(0)}% AI Confidence</>
                        ) : (
                          <><Clock className="h-3.5 w-3.5" /> Processing...</>
                        )}
                      </div>
                      {doc.status !== 'verified' && (
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50">
                          Verify
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="activity" className="mt-0">
          <Card className="border-none shadow-sm">
            <CardHeader className="border-b">
              <CardTitle className="text-lg">Activity Timeline</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {activityLoading ? (
                <div className="p-6 space-y-6">
                  {[1,2,3].map(i => <div key={i} className="flex gap-4"><Skeleton className="h-8 w-8 rounded-full"/><div className="space-y-2 flex-1"><Skeleton className="h-4 w-1/3"/><Skeleton className="h-3 w-1/4"/></div></div>)}
                </div>
              ) : !activity || activity.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground">No activity recorded yet.</div>
              ) : (
                <div className="relative p-6">
                  <div className="absolute top-6 bottom-6 left-10 w-px bg-border"></div>
                  <div className="space-y-8">
                    {activity.map((item) => (
                      <div key={item.id} className="relative flex gap-6">
                        <div className="h-8 w-8 rounded-full bg-background border-2 border-primary/20 flex items-center justify-center shrink-0 z-10 text-primary mt-1 shadow-sm">
                          {item.action.includes('upload') ? <UploadCloud className="h-3.5 w-3.5" /> : 
                           item.action.includes('verify') ? <CheckCircle2 className="h-3.5 w-3.5" /> : 
                           <ActivitySquare className="h-3.5 w-3.5" />}
                        </div>
                        <div className="flex-1 space-y-2">
                          <div>
                            <span className="font-semibold text-sm mr-2">{item.userName}</span>
                            <span className="text-sm text-muted-foreground">{item.description || item.action}</span>
                          </div>
                          <div className="text-xs text-muted-foreground/70">
                            {format(new Date(item.createdAt), 'MMM dd, yyyy • HH:mm a')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai-data" className="mt-0">
          <Card className="border-none shadow-sm">
             <div className="p-12 text-center">
                <FileJson className="h-12 w-12 text-primary/40 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-foreground">AI Extracted Data</h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto mt-2">
                  Select a document from the Documents tab to view the extracted JSON data and confidence scores.
                </p>
             </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

import { Clock } from 'lucide-react';
