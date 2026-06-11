import React, { useState } from "react";
import { Layout } from "@/components/layout";
import { useGetHost, getGetHostQueryKey, useListChecks, useListIncidents, useUpdateHost, useTriggerHostPing } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Activity, Play, Pause, Settings, RefreshCw, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { Link, useParams } from "wouter";
import { format, formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function HostDetail() {
  const { id } = useParams<{ id: string }>();
  const hostId = parseInt(id, 10);
  const { toast } = useToast();
  
  const { data: host, isLoading: isHostLoading } = useGetHost(hostId, { query: { enabled: !!hostId, queryKey: getGetHostQueryKey(hostId) } });
  const { data: checks, isLoading: isChecksLoading } = useListChecks({ hostId, limit: 50 });
  const { data: incidents, isLoading: isIncidentsLoading } = useListIncidents({ hostId });
  
  const updateHost = useUpdateHost();
  const triggerPing = useTriggerHostPing();

  const handleToggleActive = () => {
    if (!host) return;
    updateHost.mutate({ id: hostId, data: { isActive: !host.isActive } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetHostQueryKey(hostId) });
        toast({ title: `Host ${!host.isActive ? 'resumed' : 'paused'}` });
      }
    });
  };

  const handleTriggerCheck = () => {
    triggerPing.mutate({ id: hostId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetHostQueryKey(hostId) });
        toast({ title: "Check triggered" });
      }
    });
  };

  const chartData = checks ? [...checks].reverse().map(c => ({
    time: new Date(c.checkedAt).getTime(),
    responseTime: c.responseTimeMs || 0,
    status: c.status
  })) : [];

  return (
    <Layout>
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/hosts">
            <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white hover:bg-slate-800">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white tracking-tight">{isHostLoading ? <Skeleton className="h-8 w-48 bg-slate-800" /> : host?.name}</h1>
              {host && (
                <Badge variant={host.status === 'online' ? 'default' : 'destructive'} className={host.status === 'online' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30' : 'bg-red-500/10 text-red-500 border-red-500/30'}>
                  {host.status}
                </Badge>
              )}
            </div>
            <p className="text-slate-400 font-mono text-sm mt-1">{isHostLoading ? <Skeleton className="h-4 w-32 bg-slate-800" /> : host?.target}</p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              className="border-slate-700 bg-[#0f172a] text-white hover:bg-slate-800"
              onClick={handleTriggerCheck}
              disabled={triggerPing.isPending || !host?.isActive}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${triggerPing.isPending ? 'animate-spin' : ''}`} />
              Check Now
            </Button>
            <Button 
              variant="outline" 
              className={host?.isActive ? "border-amber-500/30 text-amber-500 hover:bg-amber-500/10" : "border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10"}
              onClick={handleToggleActive}
            >
              {host?.isActive ? <><Pause className="h-4 w-4 mr-2" /> Pause</> : <><Play className="h-4 w-4 mr-2" /> Resume</>}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-[#0f172a] border-slate-800">
            <CardContent className="p-4 flex flex-col justify-center h-24">
              <p className="text-slate-400 text-sm font-medium">Uptime</p>
              <p className="text-2xl font-bold text-white mt-1">{isHostLoading ? <Skeleton className="h-8 w-16 bg-slate-800" /> : `${host?.uptimePercent?.toFixed(2) || '0.00'}%`}</p>
            </CardContent>
          </Card>
          <Card className="bg-[#0f172a] border-slate-800">
            <CardContent className="p-4 flex flex-col justify-center h-24">
              <p className="text-slate-400 text-sm font-medium">Avg Response Time</p>
              <p className="text-2xl font-bold text-white mt-1">{isHostLoading ? <Skeleton className="h-8 w-16 bg-slate-800" /> : `${host?.lastResponseTimeMs || 0}ms`}</p>
            </CardContent>
          </Card>
          <Card className="bg-[#0f172a] border-slate-800">
            <CardContent className="p-4 flex flex-col justify-center h-24">
              <p className="text-slate-400 text-sm font-medium">Check Interval</p>
              <p className="text-2xl font-bold text-white mt-1">{isHostLoading ? <Skeleton className="h-8 w-16 bg-slate-800" /> : `${(host?.checkIntervalSeconds || 0) / 60} min`}</p>
            </CardContent>
          </Card>
          <Card className="bg-[#0f172a] border-slate-800">
            <CardContent className="p-4 flex flex-col justify-center h-24">
              <p className="text-slate-400 text-sm font-medium">Type</p>
              <p className="text-2xl font-bold text-white mt-1 uppercase">{isHostLoading ? <Skeleton className="h-8 w-16 bg-slate-800" /> : host?.type}</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="response" className="w-full">
          <TabsList className="bg-[#0f172a] border border-slate-800">
            <TabsTrigger value="response" className="data-[state=active]:bg-[#1e293b] data-[state=active]:text-white">Response Time</TabsTrigger>
            <TabsTrigger value="checks" className="data-[state=active]:bg-[#1e293b] data-[state=active]:text-white">Recent Checks</TabsTrigger>
            <TabsTrigger value="incidents" className="data-[state=active]:bg-[#1e293b] data-[state=active]:text-white">Incidents</TabsTrigger>
          </TabsList>
          
          <TabsContent value="response" className="mt-4">
            <Card className="bg-[#0f172a] border-slate-800">
              <CardHeader>
                <CardTitle className="text-lg font-medium text-white flex items-center gap-2">
                  <Activity className="h-5 w-5 text-emerald-500" />
                  Response Time History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full">
                  {isChecksLoading ? (
                    <Skeleton className="w-full h-full bg-slate-800 rounded-lg" />
                  ) : chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorResponse" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis 
                          dataKey="time" 
                          stroke="#64748b" 
                          fontSize={12} 
                          tickFormatter={(time) => format(time, 'HH:mm')} 
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis 
                          stroke="#64748b" 
                          fontSize={12} 
                          tickFormatter={(val) => `${val}ms`}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc' }}
                          labelFormatter={(label) => format(new Date(label), 'MMM d, HH:mm:ss')}
                          formatter={(value) => [`${value}ms`, 'Response Time']}
                        />
                        <Area type="monotone" dataKey="responseTime" stroke="#06b6d4" fillOpacity={1} fill="url(#colorResponse)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-500">No data available yet</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="checks" className="mt-4">
            <Card className="bg-[#0f172a] border-slate-800">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-[#1e293b]/50">
                    <TableRow className="border-slate-800">
                      <TableHead className="text-slate-400">Status</TableHead>
                      <TableHead className="text-slate-400">Time</TableHead>
                      <TableHead className="text-slate-400">Response</TableHead>
                      <TableHead className="text-slate-400">Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isChecksLoading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={i} className="border-slate-800">
                          <TableCell><Skeleton className="h-4 w-16 bg-slate-800" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-24 bg-slate-800" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-12 bg-slate-800" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-32 bg-slate-800" /></TableCell>
                        </TableRow>
                      ))
                    ) : checks?.length === 0 ? (
                      <TableRow className="border-slate-800">
                        <TableCell colSpan={4} className="h-24 text-center text-slate-500">No checks recorded yet.</TableCell>
                      </TableRow>
                    ) : (
                      checks?.map(check => (
                        <TableRow key={check.id} className="border-slate-800">
                          <TableCell>
                            {check.status === 'online' ? 
                              <span className="flex items-center text-emerald-500 text-sm"><CheckCircle2 className="h-4 w-4 mr-1" /> Online</span> :
                              <span className="flex items-center text-red-500 text-sm"><XCircle className="h-4 w-4 mr-1" /> Offline</span>
                            }
                          </TableCell>
                          <TableCell className="text-slate-300 text-sm">{format(new Date(check.checkedAt), 'MMM d, HH:mm:ss')}</TableCell>
                          <TableCell className="text-slate-300 text-sm font-mono">{check.responseTimeMs ? `${check.responseTimeMs}ms` : '-'}</TableCell>
                          <TableCell className="text-slate-400 text-sm truncate max-w-xs">{check.errorMessage || 'OK'}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="incidents" className="mt-4">
             <Card className="bg-[#0f172a] border-slate-800">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-[#1e293b]/50">
                    <TableRow className="border-slate-800">
                      <TableHead className="text-slate-400">Status</TableHead>
                      <TableHead className="text-slate-400">Started</TableHead>
                      <TableHead className="text-slate-400">Resolved</TableHead>
                      <TableHead className="text-slate-400">Duration</TableHead>
                      <TableHead className="text-slate-400">Error</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isIncidentsLoading ? (
                      Array.from({ length: 3 }).map((_, i) => (
                        <TableRow key={i} className="border-slate-800">
                          <TableCell><Skeleton className="h-4 w-16 bg-slate-800" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-24 bg-slate-800" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-24 bg-slate-800" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-16 bg-slate-800" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-32 bg-slate-800" /></TableCell>
                        </TableRow>
                      ))
                    ) : incidents?.length === 0 ? (
                      <TableRow className="border-slate-800">
                        <TableCell colSpan={5} className="h-24 text-center text-slate-500">No incidents recorded for this host.</TableCell>
                      </TableRow>
                    ) : (
                      incidents?.map(incident => (
                        <TableRow key={incident.id} className="border-slate-800">
                          <TableCell>
                            <Badge variant={incident.status === 'open' ? 'destructive' : 'outline'} className={incident.status === 'resolved' ? 'text-emerald-500 border-emerald-500/30' : ''}>
                              {incident.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-slate-300 text-sm">{format(new Date(incident.startedAt), 'MMM d, HH:mm:ss')}</TableCell>
                          <TableCell className="text-slate-300 text-sm">{incident.resolvedAt ? format(new Date(incident.resolvedAt), 'MMM d, HH:mm:ss') : '-'}</TableCell>
                          <TableCell className="text-slate-300 text-sm">{incident.durationSeconds ? `${Math.floor(incident.durationSeconds / 60)}m ${incident.durationSeconds % 60}s` : '-'}</TableCell>
                          <TableCell className="text-slate-400 text-sm truncate max-w-xs">{incident.errorMessage}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
