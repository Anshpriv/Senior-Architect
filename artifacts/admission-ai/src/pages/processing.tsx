import { useGetProcessingQueue, useGetAiQueueStats, getGetProcessingQueueQueryKey, getGetAiQueueStatsQueryKey } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Activity, Clock, CheckCircle2, AlertCircle, RefreshCw, Cpu, Layers } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useEffect, useState } from 'react';

export default function ProcessingQueue() {
  // Use a state to force refetch manually since standard polling via generated hooks might need specific options setup
  const [tick, setTick] = useState(0);
  
  // Polling simulation every 5s
  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 5000);
    return () => clearInterval(timer);
  }, []);

  const { data: queue, isLoading: queueLoading } = useGetProcessingQueue({ query: { enabled: true, refetchInterval: 5000, queryKey: getGetProcessingQueueQueryKey() } });
  const { data: stats, isLoading: statsLoading } = useGetAiQueueStats({ query: { enabled: true, refetchInterval: 5000, queryKey: getGetAiQueueStatsQueryKey() } });

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'queued': return { icon: Clock, color: 'text-amber-500', bg: 'bg-amber-100', text: 'Queued', bar: 10 };
      case 'ocr_processing': return { icon: RefreshCw, color: 'text-blue-500', bg: 'bg-blue-100', text: 'Running OCR', bar: 40, animate: true };
      case 'ai_processing': return { icon: Cpu, color: 'text-purple-500', bg: 'bg-purple-100', text: 'AI Extraction', bar: 75, animate: true };
      case 'completed': return { icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-100', text: 'Completed', bar: 100 };
      case 'failed': return { icon: AlertCircle, color: 'text-rose-500', bg: 'bg-rose-100', text: 'Failed', bar: 100 };
      default: return { icon: Activity, color: 'text-gray-500', bg: 'bg-gray-100', text: status, bar: 0 };
    }
  };

  const statCards = [
    { label: 'In Queue', value: stats?.queued, color: 'border-amber-500/20 bg-amber-500/5' },
    { label: 'Running OCR', value: stats?.ocrProcessing, color: 'border-blue-500/20 bg-blue-500/5' },
    { label: 'AI Extraction', value: stats?.aiProcessing, color: 'border-purple-500/20 bg-purple-500/5' },
    { label: 'Completed Today', value: stats?.completedToday, color: 'border-emerald-500/20 bg-emerald-500/5' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            AI Processing Pipeline 
            <Badge variant="secondary" className="animate-pulse bg-primary/10 text-primary">Live</Badge>
          </h1>
          <p className="text-muted-foreground mt-1">Real-time status of document OCR and AI data extraction.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <Card key={i} className={`border shadow-sm ${stat.color}`}>
            <CardContent className="p-4 flex flex-col justify-center items-center text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">{stat.label}</p>
              {statsLoading ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <p className="text-3xl font-bold">{stat.value || 0}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader className="border-b bg-card rounded-t-xl pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            Active Queue
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/20">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[120px]">Job ID</TableHead>
                  <TableHead>Document</TableHead>
                  <TableHead>Student ID</TableHead>
                  <TableHead className="w-[300px]">Pipeline Progress</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {queueLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-2 w-full rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : !queue || queue.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-48 text-center text-muted-foreground">
                      No active processing jobs in queue.
                    </TableCell>
                  </TableRow>
                ) : (
                  queue.map((job) => {
                    const display = getStatusDisplay(job.status);
                    const Icon = display.icon;
                    return (
                      <TableRow key={job.jobId} className="hover:bg-muted/30">
                        <TableCell className="font-mono text-xs text-muted-foreground">{job.jobId.substring(0, 8)}</TableCell>
                        <TableCell className="font-medium max-w-[200px] truncate" title={job.fileName}>{job.fileName}</TableCell>
                        <TableCell className="text-sm">#{job.studentId}</TableCell>
                        <TableCell>
                          <div className="space-y-1.5 w-full pr-4">
                            <div className="flex justify-between text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                              <span>Queue</span>
                              <span>OCR</span>
                              <span>AI</span>
                              <span>Done</span>
                            </div>
                            <div className="relative h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                              <div 
                                className={`absolute top-0 left-0 h-full bg-primary rounded-full transition-all duration-1000 ease-in-out ${display.animate ? 'animate-pulse' : ''}`}
                                style={{ width: `${job.progress || display.bar}%` }}
                              />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`border-transparent ${display.bg} ${display.color}`}>
                            <Icon className={`h-3 w-3 mr-1 ${display.animate ? 'animate-spin' : ''}`} />
                            {display.text}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(job.createdAt))}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
