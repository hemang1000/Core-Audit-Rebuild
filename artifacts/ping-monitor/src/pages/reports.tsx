import React, { useState } from "react";
import { Layout } from "@/components/layout";
import { useGenerateReport, useListHosts } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { FileText, Download, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Reports() {
  const { toast } = useToast();
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [format, setFormat] = useState<"json" | "csv">("csv");
  const [hostId, setHostId] = useState<string>("all");
  
  const { data: hosts } = useListHosts();
  const generateReport = useGenerateReport();

  const handleGenerate = () => {
    generateReport.mutate({
      data: {
        type: period,
        period: new Date().toISOString(), // Sending current date as period reference
        format: format,
        hostId: hostId !== "all" ? parseInt(hostId) : undefined
      }
    }, {
      onSuccess: (data) => {
        toast({ title: "Report generated successfully" });
        // In a real app, this might trigger a file download from the server response
        // For now, we simulate success
        
        // Mock download
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ping-monitor-report-${period}.${format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      },
      onError: (err) => {
        toast({ title: "Generation failed", description: err?.error || "Unknown error", variant: "destructive" });
      }
    });
  };

  return (
    <Layout>
      <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Reports</h1>
          <p className="text-slate-400 text-sm mt-1">Generate and download uptime and SLA reports</p>
        </div>

        <Card className="bg-[#0f172a] border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-emerald-500" />
              Generate New Report
            </CardTitle>
            <CardDescription className="text-slate-400">
              Create a custom report of your infrastructure's availability.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-slate-200">Time Period</Label>
                <Select value={period} onValueChange={(v: any) => setPeriod(v)}>
                  <SelectTrigger className="bg-[#020617] border-slate-700 text-white">
                    <SelectValue placeholder="Select period" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0f172a] border-slate-800 text-slate-200">
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-200">Target Hosts</Label>
                <Select value={hostId} onValueChange={setHostId}>
                  <SelectTrigger className="bg-[#020617] border-slate-700 text-white">
                    <SelectValue placeholder="Select hosts" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0f172a] border-slate-800 text-slate-200">
                    <SelectItem value="all">All Hosts</SelectItem>
                    {hosts?.map(h => (
                      <SelectItem key={h.id} value={h.id.toString()}>{h.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-200">Export Format</Label>
                <Select value={format} onValueChange={(v: any) => setFormat(v)}>
                  <SelectTrigger className="bg-[#020617] border-slate-700 text-white">
                    <SelectValue placeholder="Select format" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0f172a] border-slate-800 text-slate-200">
                    <SelectItem value="csv">CSV (Spreadsheet)</SelectItem>
                    <SelectItem value="json">JSON (API)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button 
              className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white" 
              onClick={handleGenerate}
              disabled={generateReport.isPending}
            >
              <Download className="h-4 w-4 mr-2" />
              {generateReport.isPending ? "Generating..." : "Generate & Download"}
            </Button>
          </CardContent>
        </Card>

        <div className="pt-8">
          <h2 className="text-lg font-semibold text-white mb-4">Scheduled Reports</h2>
          <Card className="bg-[#0f172a] border-slate-800 border-dashed">
            <CardContent className="p-8 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 className="h-6 w-6 text-slate-500" />
              </div>
              <h3 className="text-lg font-medium text-slate-300">Weekly Summary Email</h3>
              <p className="text-slate-500 text-sm mt-1 max-w-sm">
                You will automatically receive a weekly digest of your infrastructure's performance every Monday morning.
              </p>
              <Button variant="outline" className="mt-4 border-slate-700 text-slate-300 bg-transparent hover:bg-slate-800 hover:text-white" disabled>
                Manage Schedule (Pro feature)
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
