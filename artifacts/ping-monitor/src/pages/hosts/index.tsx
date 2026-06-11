import React from "react";
import { Layout } from "@/components/layout";
import { useListHosts, useDeleteHost, useTriggerHostPing, getListHostsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Plus, Search, MoreVertical, Activity, Trash2, Edit, RefreshCw } from "lucide-react";
import { Link, useLocation } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

export default function HostList() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [search, setSearch] = React.useState("");
  
  const { data: hosts, isLoading } = useListHosts();
  const deleteHost = useDeleteHost();
  const triggerPing = useTriggerHostPing();

  const filteredHosts = hosts?.filter(h => 
    h.name.toLowerCase().includes(search.toLowerCase()) || 
    h.target.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this host?")) {
      deleteHost.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListHostsQueryKey() });
          toast({ title: "Host deleted successfully" });
        },
        onError: (err) => {
          toast({ 
            title: "Failed to delete host", 
            description: err?.error || "Unknown error",
            variant: "destructive"
          });
        }
      });
    }
  };

  const handlePing = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    triggerPing.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListHostsQueryKey() });
        toast({ title: "Check triggered successfully" });
      },
      onError: (err) => {
        toast({ 
          title: "Failed to trigger check", 
          description: err?.error || "Unknown error",
          variant: "destructive"
        });
      }
    });
  };

  return (
    <Layout>
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Hosts</h1>
            <p className="text-slate-400 text-sm mt-1">Manage and monitor your infrastructure endpoints</p>
          </div>
          <Link href="/hosts/new">
            <Button className="bg-emerald-600 hover:bg-emerald-500 text-white">
              <Plus className="h-4 w-4 mr-2" />
              Add Host
            </Button>
          </Link>
        </div>

        <Card className="bg-[#0f172a] border-slate-800">
          <div className="p-4 border-b border-slate-800 flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <Input 
                placeholder="Search hosts..." 
                className="pl-9 bg-[#020617] border-slate-700 text-white focus-visible:ring-emerald-500"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-[#1e293b]/50 hover:bg-[#1e293b]/50">
                <TableRow className="border-slate-800">
                  <TableHead className="text-slate-400 font-medium">Status</TableHead>
                  <TableHead className="text-slate-400 font-medium">Name & Target</TableHead>
                  <TableHead className="text-slate-400 font-medium">Type</TableHead>
                  <TableHead className="text-slate-400 font-medium">Uptime</TableHead>
                  <TableHead className="text-slate-400 font-medium">Response</TableHead>
                  <TableHead className="text-slate-400 font-medium">Last Checked</TableHead>
                  <TableHead className="text-right text-slate-400 font-medium"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i} className="border-slate-800">
                      <TableCell><Skeleton className="h-4 w-16 bg-slate-800" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32 bg-slate-800" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-12 bg-slate-800" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16 bg-slate-800" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16 bg-slate-800" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24 bg-slate-800" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-8 rounded-md bg-slate-800 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredHosts?.length === 0 ? (
                  <TableRow className="border-slate-800">
                    <TableCell colSpan={7} className="h-48 text-center text-slate-500">
                      {search ? "No hosts found matching your search." : "No hosts added yet. Click 'Add Host' to get started."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredHosts?.map((host) => (
                    <TableRow 
                      key={host.id} 
                      className="border-slate-800 hover:bg-[#1e293b]/50 cursor-pointer group"
                      onClick={() => setLocation(`/hosts/${host.id}`)}
                    >
                      <TableCell>
                        <StatusBadge status={host.status} isActive={host.isActive} />
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-slate-200">{host.name}</div>
                        <div className="text-xs text-slate-500 font-mono mt-0.5">{host.target}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs bg-slate-800 border-slate-700 text-slate-300">
                          {host.type.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-slate-300">
                        {host.uptimePercent ? `${host.uptimePercent.toFixed(2)}%` : '-'}
                      </TableCell>
                      <TableCell className="text-slate-300">
                        {host.lastResponseTimeMs ? `${host.lastResponseTimeMs}ms` : '-'}
                      </TableCell>
                      <TableCell className="text-slate-400 text-sm">
                        {host.lastCheckedAt ? formatDistanceToNow(new Date(host.lastCheckedAt), { addSuffix: true }) : 'Never'}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                              <MoreVertical className="h-4 w-4 text-slate-400" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-[#0f172a] border-slate-800 text-slate-200">
                            <DropdownMenuItem onClick={() => setLocation(`/hosts/${host.id}`)} className="focus:bg-slate-800 focus:text-white cursor-pointer">
                              <Activity className="h-4 w-4 mr-2" /> View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={(e) => handlePing(host.id, e)} className="focus:bg-slate-800 focus:text-white cursor-pointer">
                              <RefreshCw className="h-4 w-4 mr-2" /> Trigger Check
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-slate-800" />
                            <DropdownMenuItem onClick={(e) => handleDelete(host.id, e)} className="text-red-500 focus:bg-red-500/10 focus:text-red-500 cursor-pointer">
                              <Trash2 className="h-4 w-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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

function StatusBadge({ status, isActive }: { status: string, isActive?: boolean }) {
  if (!isActive) return <Badge variant="outline" className="bg-slate-800/50 border-slate-700 text-slate-400">Paused</Badge>;
  
  if (status === 'online') {
    return (
      <Badge variant="outline" className="bg-emerald-500/10 border-emerald-500/30 text-emerald-500 gap-1.5 pl-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
        Online
      </Badge>
    );
  }
  if (status === 'offline') {
    return (
      <Badge variant="outline" className="bg-red-500/10 border-red-500/30 text-red-500 gap-1.5 pl-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
        Offline
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="bg-slate-800 border-slate-700 text-slate-400 gap-1.5 pl-1.5">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
      Unknown
    </Badge>
  );
}
