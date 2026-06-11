import React from "react";
import { Layout } from "@/components/layout";
import { useAdminListUsers, useAdminGetStats, useAdminSuspendUser, getAdminListUsersQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Shield, Users, Activity, AlertTriangle, Ban, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { queryClient } from "@/lib/queryClient";

export default function Admin() {
  const { toast } = useToast();
  
  // Orval hooks automatically throw or handle errors. If the user is not an admin, 
  // the API should return 403. In a real app we'd catch that and show an unauthorized page.
  const { data: stats, isLoading: statsLoading, error: statsError } = useAdminGetStats();
  const { data: users, isLoading: usersLoading } = useAdminListUsers();
  
  const suspendUser = useAdminSuspendUser();

  const handleToggleSuspend = (clerkId: string, currentStatus: boolean) => {
    if (confirm(`Are you sure you want to ${currentStatus ? 'unsuspend' : 'suspend'} this user?`)) {
      suspendUser.mutate({ data: { clerkId, isSuspended: !currentStatus } }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getAdminListUsersQueryKey() });
          toast({ title: `User ${currentStatus ? 'unsuspended' : 'suspended'} successfully` });
        },
        onError: (err) => toast({ title: "Action failed", description: err?.error, variant: "destructive" })
      });
    }
  };

  if (statsError) {
    return (
      <Layout>
        <div className="p-8 flex flex-col items-center justify-center min-h-[60vh] text-center">
          <Shield className="h-16 w-16 text-red-500 mb-4 opacity-50" />
          <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
          <p className="text-slate-400 max-w-md">You do not have administrator privileges to view this page.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Shield className="h-6 w-6 text-emerald-500" />
            Admin Console
          </h1>
          <p className="text-slate-400 text-sm mt-1">Platform-wide statistics and user management</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Users" value={stats?.totalUsers} icon={Users} loading={statsLoading} />
          <StatCard title="Total Hosts" value={stats?.totalHosts} icon={Activity} loading={statsLoading} iconColor="text-emerald-500" />
          <StatCard title="Total Incidents" value={stats?.totalIncidents} icon={AlertTriangle} loading={statsLoading} iconColor="text-red-500" />
          <StatCard title="Active Subs" value={stats?.activeSubscriptions} icon={CheckCircle2} loading={statsLoading} iconColor="text-cyan-500" />
        </div>

        <Card className="bg-[#0f172a] border-slate-800">
          <CardHeader className="border-b border-slate-800 bg-[#1e293b]/30">
            <CardTitle className="text-white text-lg font-medium">Platform Users</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-[#1e293b]/50">
                <TableRow className="border-slate-800">
                  <TableHead className="text-slate-400">User</TableHead>
                  <TableHead className="text-slate-400">Plan</TableHead>
                  <TableHead className="text-slate-400">Hosts</TableHead>
                  <TableHead className="text-slate-400">Status</TableHead>
                  <TableHead className="text-slate-400">Joined</TableHead>
                  <TableHead className="text-right text-slate-400">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usersLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i} className="border-slate-800">
                      <TableCell><Skeleton className="h-8 w-32 bg-slate-800" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 bg-slate-800" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-12 bg-slate-800" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-20 bg-slate-800" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-24 bg-slate-800" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 bg-slate-800 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : users?.length === 0 ? (
                  <TableRow className="border-slate-800">
                    <TableCell colSpan={6} className="text-center p-8 text-slate-500">No users found</TableCell>
                  </TableRow>
                ) : (
                  users?.map(user => (
                    <TableRow key={user.clerkId} className="border-slate-800">
                      <TableCell>
                        <div className="font-medium text-slate-200">{user.displayName || 'Unknown'}</div>
                        <div className="text-xs text-slate-500">{user.email}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-slate-800 text-slate-300 border-slate-700 uppercase text-[10px]">
                          {user.planId}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-slate-300 font-mono">{user.hostCount}</TableCell>
                      <TableCell>
                        {user.isSuspended ? (
                          <Badge variant="destructive" className="bg-red-500/10 text-red-500 border-red-500/30">Suspended</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/30">Active</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-slate-400 text-sm">
                        {format(new Date(user.createdAt), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleToggleSuspend(user.clerkId, user.isSuspended)}
                          className={user.isSuspended 
                            ? "border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10" 
                            : "border-red-500/30 text-red-500 hover:bg-red-500/10"}
                          disabled={suspendUser.isPending}
                        >
                          {user.isSuspended ? (
                            <><CheckCircle2 className="h-3 w-3 mr-1" /> Unsuspend</>
                          ) : (
                            <><Ban className="h-3 w-3 mr-1" /> Suspend</>
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function StatCard({ title, value, icon: Icon, iconColor = "text-slate-400", loading }: any) {
  return (
    <Card className="bg-[#0f172a] border-slate-800">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-400 mb-1">{title}</p>
            {loading ? (
              <Skeleton className="h-8 w-16 bg-slate-800" />
            ) : (
              <h3 className="text-3xl font-bold text-white">{value !== undefined ? value : '-'}</h3>
            )}
          </div>
          <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/50">
            <Icon className={`h-6 w-6 ${iconColor}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
