import React from "react";
import { Layout } from "@/components/layout";
import { useCreateHost, getListHostsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { ArrowLeft, Save, Server } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.enum(["ping", "http", "https", "api", "ssl", "port"]),
  target: z.string().min(1, "Target is required"),
  port: z.string().optional().transform(val => val ? parseInt(val) : undefined),
  checkIntervalSeconds: z.string().transform(val => parseInt(val)),
  alertEmail: z.string().email("Invalid email").optional().or(z.literal("")),
});

type FormValues = z.infer<typeof formSchema>;

export default function NewHost() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createHost = useCreateHost();

  const { register, handleSubmit, control, watch, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: "https",
      checkIntervalSeconds: "300",
    }
  });

  const watchType = watch("type");

  const onSubmit = async (data: FormValues) => {
    createHost.mutate({
      data: {
        name: data.name,
        type: data.type,
        target: data.target,
        port: data.port,
        checkIntervalSeconds: data.checkIntervalSeconds,
        alertEmail: data.alertEmail || undefined,
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListHostsQueryKey() });
        toast({ title: "Host created successfully" });
        setLocation("/hosts");
      },
      onError: (err) => {
        toast({ 
          title: "Failed to create host", 
          description: err?.error || "Unknown error",
          variant: "destructive"
        });
      }
    });
  };

  return (
    <Layout>
      <div className="p-6 md:p-8 max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/hosts">
            <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white hover:bg-slate-800">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Add New Host</h1>
            <p className="text-slate-400 text-sm mt-1">Configure a new endpoint to monitor</p>
          </div>
        </div>

        <Card className="bg-[#0f172a] border-slate-800">
          <CardHeader className="border-b border-slate-800 bg-[#1e293b]/30">
            <CardTitle className="text-lg font-medium text-white flex items-center gap-2">
              <Server className="h-5 w-5 text-emerald-500" />
              Host Configuration
            </CardTitle>
            <CardDescription className="text-slate-400">
              Provide the details of the service you want to monitor.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-slate-200">Name</Label>
                  <Input 
                    id="name" 
                    placeholder="e.g. Production API" 
                    className="bg-[#020617] border-slate-700 text-white focus-visible:ring-emerald-500"
                    {...register("name")}
                  />
                  {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="type" className="text-slate-200">Monitor Type</Label>
                  <Controller
                    control={control}
                    name="type"
                    render={({ field }) => (
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <SelectTrigger className="bg-[#020617] border-slate-700 text-white focus:ring-emerald-500">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#0f172a] border-slate-800 text-slate-200">
                          <SelectItem value="https">HTTPS (Website/API)</SelectItem>
                          <SelectItem value="http">HTTP</SelectItem>
                          <SelectItem value="ping">ICMP Ping</SelectItem>
                          <SelectItem value="api">API Endpoint</SelectItem>
                          <SelectItem value="ssl">SSL Certificate</SelectItem>
                          <SelectItem value="port">TCP Port</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="target" className="text-slate-200">Target (Hostname or IP)</Label>
                  <Input 
                    id="target" 
                    placeholder={watchType === 'https' || watchType === 'http' ? "e.g. api.example.com" : "e.g. 192.168.1.1"} 
                    className="bg-[#020617] border-slate-700 text-white focus-visible:ring-emerald-500 font-mono text-sm"
                    {...register("target")}
                  />
                  {errors.target && <p className="text-xs text-red-500">{errors.target.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="port" className="text-slate-200">Port (Optional)</Label>
                  <Input 
                    id="port" 
                    type="number"
                    placeholder={watchType === 'port' ? "e.g. 5432" : "Leave empty for default"} 
                    className="bg-[#020617] border-slate-700 text-white focus-visible:ring-emerald-500 font-mono text-sm"
                    {...register("port")}
                  />
                  {errors.port && <p className="text-xs text-red-500">{errors.port.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="checkInterval" className="text-slate-200">Check Interval</Label>
                  <Controller
                    control={control}
                    name="checkIntervalSeconds"
                    render={({ field }) => (
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <SelectTrigger className="bg-[#020617] border-slate-700 text-white focus:ring-emerald-500">
                          <SelectValue placeholder="Select interval" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#0f172a] border-slate-800 text-slate-200">
                          <SelectItem value="30">30 seconds</SelectItem>
                          <SelectItem value="60">1 minute</SelectItem>
                          <SelectItem value="300">5 minutes</SelectItem>
                          <SelectItem value="600">10 minutes</SelectItem>
                          <SelectItem value="1800">30 minutes</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="alertEmail" className="text-slate-200">Alert Email (Optional)</Label>
                  <Input 
                    id="alertEmail" 
                    type="email"
                    placeholder="e.g. devops@company.com" 
                    className="bg-[#020617] border-slate-700 text-white focus-visible:ring-emerald-500"
                    {...register("alertEmail")}
                  />
                  {errors.alertEmail && <p className="text-xs text-red-500">{errors.alertEmail.message}</p>}
                  <p className="text-xs text-slate-500">Overrides account-level notification settings</p>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-4">
                <Link href="/hosts">
                  <Button type="button" variant="outline" className="border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white">
                    Cancel
                  </Button>
                </Link>
                <Button type="submit" disabled={isSubmitting} className="bg-emerald-600 hover:bg-emerald-500 text-white">
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">Saving...</span>
                  ) : (
                    <span className="flex items-center gap-2"><Save className="h-4 w-4" /> Save Host</span>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
