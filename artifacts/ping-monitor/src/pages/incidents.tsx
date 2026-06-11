import React, { useState } from "react";
import { Layout } from "@/components/layout";
import { useListIncidents, useResolveIncident, getListIncidentsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, CheckCircle2, Search, Activity } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatDistanceToNow, format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

export default function Incidents() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  const queryParams = statusFilter === "all" ? {} : { status: statusFilter as any };
  const { data: incidents, isLoading } = useListIncidents(queryParams);
  const resolveIncident = useResolveIncident();

  const filteredIncidents = incidents?.filter(i => 
    i.hostName.toLowerCase().includes(search.toLowerCase()) || 
    (i.errorMessage && i.errorMessage.toLowerCase().includes(search.toLowerCase()))
  );

  const handleResolve = (id: number) => {
    resolveIncident.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
        toast({ title: "Incident resolved manually" });
      },
      onError: (err) => {
        toast({ title: "Failed to resolve", description: err?.error || "Unknown error", variant: "destructive" });
      }
    });
  };

  return (
    <Layout>
      <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Incidents</h1>
            <p className="text-slate-400 text-sm mt-1">History of outages and degradations</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <Input 
              placeholder="Search incidents..." 
              className="pl-9 bg-[#0f172a] border-slate-800 text-white focus-visible:ring-emerald-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px] bg-[#0f172a] border-slate-800 text-white focus:ring-emerald-500">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent className="bg-[#0f172a] border-slate-800 text-slate-200">
              <SelectItem value="all">All Incidents</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-4">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="bg-[#0f172a] border-slate-800">
                <CardContent className="p-6"><Skeleton className="h-16 w-full bg-slate-800" /></CardContent>
              </Card>
            ))
          ) : filteredIncidents?.length === 0 ? (
            <div className="text-center py-16 bg-[#0f172a] rounded-xl border border-slate-800">
              <CheckCircle2 className="h-12 w-12 text-emerald-500/50 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white">All Clear</h3>
              <p className="text-slate-400 mt-1">No incidents match your current filters.</p>
            </div>
          ) : (
            filteredIncidents?.map((incident) => (
              <Card key={incident.id} className={`bg-[#0f172a] border-slate-800 overflow-hidden ${incident.status === 'open' ? 'border-l-4 border-l-red-500' : 'border-l-4 border-l-emerald-500'}`}>
                <CardContent className="p-0">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 gap-4">
                    <div className="flex items-start gap-4">
                      <div className={`mt-1 p-2 rounded-full ${incident.status === 'open' ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                        {incident.status === 'open' ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-lg font-bold text-white">{incident.hostName}</h3>
                          <Badge variant={incident.status === 'open' ? 'destructive' : 'outline'} className={incident.status === 'resolved' ? 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10' : ''}>
                            {incident.status}
                          </Badge>
                        </div>
                        <p className="text-slate-300 text-sm mb-2">{incident.errorMessage}</p>
                        <div className="flex items-center gap-4 text-xs text-slate-500 font-mono">
                          <span>Started: {format(new Date(incident.startedAt), 'MMM d, HH:mm:ss')}</span>
                          {incident.resolvedAt && (
                            <>
                              <span>•</span>
                              <span>Resolved: {format(new Date(incident.resolvedAt), 'MMM d, HH:mm:ss')}</span>
                              <span>•</span>
                              <span>Duration: {incident.durationSeconds ? `${Math.floor(incident.durationSeconds / 60)}m ${incident.durationSeconds % 60}s` : '-'}</span>
                            </>
                          )}
                          {incident.status === 'open' && (
                            <>
                              <span>•</span>
                              <span className="text-amber-500">Ongoing ({formatDistanceToNow(new Date(incident.startedAt))})</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    {incident.status === 'open' && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700 self-end sm:self-auto shrink-0"
                        onClick={() => handleResolve(incident.id)}
                        disabled={resolveIncident.isPending}
                      >
                        Mark Resolved
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}
