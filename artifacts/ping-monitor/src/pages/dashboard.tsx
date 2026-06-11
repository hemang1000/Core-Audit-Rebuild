import React from "react";
import { Layout } from "@/components/layout";
import { useGetDashboardSummary, useGetUptimeChart, useGetResponseTimes, useGetRecentIncidents } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Server, AlertTriangle, AlertCircle, Clock, CheckCircle2 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary();
  const { data: uptimeData, isLoading: isUptimeLoading } = useGetUptimeChart({});
  const { data: responseTimes, isLoading: isResponseTimesLoading } = useGetResponseTimes();
  const { data: recentIncidents, isLoading: isIncidentsLoading } = useGetRecentIncidents();

  return (
    <Layout>
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Dashboard</h1>
            <p className="text-slate-400 text-sm mt-1">Overview of your infrastructure status</p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total Hosts" 
            value={summary?.totalHosts} 
            icon={Server} 
            loading={isSummaryLoading}
            subtitle={`${summary?.hostUsage} / ${summary?.hostLimit} used`}
          />
          <StatCard 
            title="Online" 
            value={summary?.onlineHosts} 
            icon={CheckCircle2} 
            iconColor="text-emerald-500"
            loading={isSummaryLoading} 
          />
          <StatCard 
            title="Offline" 
            value={summary?.offlineHosts} 
            icon={AlertCircle} 
            iconColor="text-red-500"
            loading={isSummaryLoading}
            alert={summary && summary.offlineHosts > 0}
          />
          <StatCard 
            title="Active Incidents" 
            value={summary?.activeIncidents} 
            icon={AlertTriangle} 
            iconColor="text-amber-500"
            loading={isSummaryLoading} 
            alert={summary && summary.activeIncidents > 0}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Uptime Chart */}
          <Card className="col-span-1 lg:col-span-2 bg-[#0f172a] border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-medium text-white flex items-center gap-2">
                <Activity className="h-5 w-5 text-emerald-500" />
                24h Uptime
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full mt-4">
                {isUptimeLoading ? (
                  <Skeleton className="w-full h-full bg-slate-800 rounded-lg" />
                ) : uptimeData && uptimeData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={uptimeData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorUptime" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis 
                        dataKey="hour" 
                        stroke="#64748b" 
                        fontSize={12} 
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => format(new Date(value), 'HH:mm')}
                      />
                      <YAxis 
                        stroke="#64748b" 
                        fontSize={12} 
                        tickLine={false} 
                        axisLine={false}
                        domain={[0, 'dataMax']}
                      />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc' }}
                        itemStyle={{ color: '#10b981' }}
                        labelFormatter={(label) => format(new Date(label), 'MMM d, HH:mm')}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="onlineCount" 
                        stroke="#10b981" 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill="url(#colorUptime)" 
                        name="Online Hosts"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500">
                    No data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Incidents */}
          <Card className="col-span-1 bg-[#0f172a] border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-medium text-white flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Recent Incidents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 mt-4">
                {isIncidentsLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="w-full h-16 bg-slate-800 rounded-md" />
                  ))
                ) : recentIncidents && recentIncidents.length > 0 ? (
                  recentIncidents.slice(0, 5).map((incident) => (
                    <div key={incident.id} className="p-3 rounded-lg border border-slate-800 bg-[#020617] flex flex-col gap-2">
                      <div className="flex justify-between items-start">
                        <span className="font-medium text-slate-200 truncate pr-2">{incident.hostName}</span>
                        <Badge variant={incident.status === 'open' ? 'destructive' : 'outline'} className={incident.status === 'resolved' ? 'text-emerald-500 border-emerald-500/30' : ''}>
                          {incident.status}
                        </Badge>
                      </div>
                      <div className="flex justify-between items-center text-xs text-slate-400">
                        <span className="truncate">{incident.errorMessage || "Check failed"}</span>
                        <span className="whitespace-nowrap ml-2">
                          {format(new Date(incident.startedAt), 'MMM d, HH:mm')}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-slate-500">
                    <CheckCircle2 className="h-8 w-8 text-slate-600 mx-auto mb-2" />
                    <p>No recent incidents</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Response Times */}
        <Card className="bg-[#0f172a] border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium text-white flex items-center gap-2">
              <Clock className="h-5 w-5 text-cyan-500" />
              Average Response Times
            </CardTitle>
          </CardHeader>
          <CardContent>
             <div className="h-[250px] w-full mt-4">
                {isResponseTimesLoading ? (
                  <Skeleton className="w-full h-full bg-slate-800 rounded-lg" />
                ) : responseTimes && responseTimes.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={responseTimes} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis 
                        dataKey="hostName" 
                        stroke="#64748b" 
                        fontSize={12} 
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        stroke="#64748b" 
                        fontSize={12} 
                        tickLine={false} 
                        axisLine={false}
                        tickFormatter={(value) => `${value}ms`}
                      />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc' }}
                        itemStyle={{ color: '#06b6d4' }}
                        formatter={(value) => [`${value}ms`, 'Avg Response']}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="avgResponseTimeMs" 
                        stroke="#06b6d4" 
                        strokeWidth={2}
                        dot={{ r: 4, fill: '#0f172a', strokeWidth: 2 }}
                        activeDot={{ r: 6, fill: '#06b6d4' }}
                        name="Avg Response Time"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500">
                    No data available
                  </div>
                )}
              </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function StatCard({ 
  title, 
  value, 
  icon: Icon, 
  iconColor = "text-slate-400", 
  loading,
  subtitle,
  alert = false
}: { 
  title: string; 
  value?: number | string | null; 
  icon: any; 
  iconColor?: string; 
  loading: boolean;
  subtitle?: string;
  alert?: boolean;
}) {
  return (
    <Card className={`bg-[#0f172a] border-slate-800 ${alert ? 'border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.1)]' : ''}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-400 mb-1">{title}</p>
            {loading ? (
              <Skeleton className="h-8 w-16 bg-slate-800" />
            ) : (
              <div className="flex items-baseline gap-2">
                <h3 className={`text-3xl font-bold ${alert ? 'text-red-500' : 'text-white'}`}>
                  {value !== undefined && value !== null ? value : '-'}
                </h3>
              </div>
            )}
            {subtitle && !loading && (
              <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
            )}
          </div>
          <div className={`p-3 rounded-xl ${alert ? 'bg-red-500/10' : 'bg-slate-800/50'}`}>
            <Icon className={`h-6 w-6 ${alert ? 'text-red-500' : iconColor}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
