import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useGetDashboardStats, useGetWeeklyUploads, useGetDepartmentAdmissions, useGetDashboardRecentActivity, useGetAdmissionTrends, getGetDashboardStatsQueryKey, getGetWeeklyUploadsQueryKey, getGetDepartmentAdmissionsQueryKey, getGetDashboardRecentActivityQueryKey, getGetAdmissionTrendsQueryKey } from '@workspace/api-client-react';
import { Users, Upload, CheckCircle2, Clock, XCircle, AlertCircle, FileText, Cpu, ActivitySquare } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({ query: { enabled: true, queryKey: getGetDashboardStatsQueryKey() } });
  const { data: weeklyData, isLoading: weeklyLoading } = useGetWeeklyUploads({ query: { enabled: true, queryKey: getGetWeeklyUploadsQueryKey() } });
  const { data: deptData, isLoading: deptLoading } = useGetDepartmentAdmissions({ query: { enabled: true, queryKey: getGetDepartmentAdmissionsQueryKey() } });
  const { data: trendsData, isLoading: trendsLoading } = useGetAdmissionTrends({ query: { enabled: true, queryKey: getGetAdmissionTrendsQueryKey() } });
  const { data: recentActivity, isLoading: activityLoading } = useGetDashboardRecentActivity({ limit: 10 }, { query: { enabled: true, queryKey: getGetDashboardRecentActivityQueryKey({ limit: 10 }) } });

  const statCards = [
    { title: 'Total Students', value: stats?.totalStudents, icon: Users, color: 'text-indigo-500', bg: 'bg-indigo-50 dark:bg-indigo-500/10' },
    { title: 'Today\'s Uploads', value: stats?.todayUploads, icon: Upload, color: 'text-sky-500', bg: 'bg-sky-50 dark:bg-sky-500/10' },
    { title: 'Verified', value: stats?.verifiedStudents, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
    { title: 'Pending', value: stats?.pendingStudents, icon: Clock, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-500/10' },
    { title: 'Rejected', value: stats?.rejectedStudents, icon: XCircle, color: 'text-rose-500', bg: 'bg-rose-50 dark:bg-rose-500/10' },
    { title: 'Incomplete', value: stats?.incompleteStudents, icon: AlertCircle, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
    { title: 'Total Documents', value: stats?.totalDocuments, icon: FileText, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
    { title: 'AI Queue', value: stats?.processingQueue, icon: Cpu, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10' },
  ];

  const chartColors = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of admission document processing and verification status.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1, duration: 0.4 }}
            key={stat.title}
          >
            <Card className="hover-elevate transition-shadow border-none shadow-sm h-full">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{stat.title}</p>
                    {statsLoading ? (
                      <Skeleton className="h-8 w-16" />
                    ) : (
                      <p className="text-3xl font-bold tracking-tight">{stat.value?.toLocaleString() || '0'}</p>
                    )}
                  </div>
                  <div className={`p-3 rounded-xl ${stat.bg}`}>
                    <stat.icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Uploads Chart */}
        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Weekly Processing Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {weeklyLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <RechartsTooltip
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)' }}
                      cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    <Bar dataKey="uploads" name="Uploaded" fill={chartColors[1]} radius={[4, 4, 0, 0]} maxBarSize={40} />
                    <Bar dataKey="processed" name="AI Processed" fill={chartColors[0]} radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Department Admissions Chart */}
        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Admissions by Department</CardTitle>
          </CardHeader>
          <CardContent>
            {deptLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deptData || []} layout="vertical" margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <YAxis dataKey="department" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <RechartsTooltip
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)' }}
                      cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="verified" name="Verified" stackId="a" fill={chartColors[2]} radius={[0, 0, 0, 0]} maxBarSize={30} />
                    <Bar dataKey="pending" name="Pending" stackId="a" fill={chartColors[1]} radius={[0, 4, 4, 0]} maxBarSize={30} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Admission Trends */}
        <Card className="border-none shadow-sm lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Admission Trends (Yearly)</CardTitle>
          </CardHeader>
          <CardContent>
            {trendsLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendsData || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <RechartsTooltip
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)' }}
                    />
                    <Line type="monotone" dataKey="admissions" name="Admissions" stroke={chartColors[0]} strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="border-none shadow-sm flex flex-col">
          <CardHeader className="pb-3 border-b border-border/50">
            <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-auto">
            {activityLoading ? (
              <div className="p-4 space-y-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {recentActivity?.map((activity) => (
                  <div key={activity.id} className="p-4 flex gap-3 hover:bg-muted/50 transition-colors">
                    <div className="mt-0.5">
                      {activity.action.includes('verify') ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      ) : activity.action.includes('reject') ? (
                        <XCircle className="h-5 w-5 text-rose-500" />
                      ) : activity.action.includes('upload') ? (
                        <Upload className="h-5 w-5 text-sky-500" />
                      ) : activity.action.includes('process') ? (
                        <Cpu className="h-5 w-5 text-purple-500" />
                      ) : (
                        <ActivitySquare className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="text-sm font-medium leading-none">
                        <span className="text-foreground">{activity.userName}</span>
                        <span className="text-muted-foreground font-normal mx-1">{activity.action}</span>
                        {activity.studentName && (
                          <span className="text-primary truncate">{activity.studentName}</span>
                        )}
                      </p>
                      {activity.description && (
                        <p className="text-xs text-muted-foreground truncate">{activity.description}</p>
                      )}
                      <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                        {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                ))}
                {(!recentActivity || recentActivity.length === 0) && (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    No recent activity
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
