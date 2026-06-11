import React from "react";
import { Layout } from "@/components/layout";
import { useGetMe, useUpdateMe, useGetNotificationSettings, useUpdateNotificationSettings, getGetMeQueryKey, getGetNotificationSettingsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { User, Bell, Mail, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

export default function Settings() {
  const { toast } = useToast();
  
  const { data: profile, isLoading: profileLoading } = useGetMe();
  const { data: notifications, isLoading: notificationsLoading } = useGetNotificationSettings();
  
  const updateProfile = useUpdateMe();
  const updateNotifications = useUpdateNotificationSettings();

  const [displayName, setDisplayName] = React.useState("");
  
  // Notification states
  const [emailAlerts, setEmailAlerts] = React.useState(true);
  const [alertOnOffline, setAlertOnOffline] = React.useState(true);
  const [alertOnRecovery, setAlertOnRecovery] = React.useState(true);
  const [alertEmail, setAlertEmail] = React.useState("");

  React.useEffect(() => {
    if (profile?.displayName) setDisplayName(profile.displayName);
  }, [profile]);

  React.useEffect(() => {
    if (notifications) {
      setEmailAlerts(notifications.emailAlerts);
      setAlertOnOffline(notifications.alertOnOffline);
      setAlertOnRecovery(notifications.alertOnRecovery);
      setAlertEmail(notifications.alertEmail || "");
    }
  }, [notifications]);

  const handleSaveProfile = () => {
    updateProfile.mutate({ data: { displayName } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        toast({ title: "Profile updated successfully" });
      },
      onError: () => toast({ title: "Failed to update profile", variant: "destructive" })
    });
  };

  const handleSaveNotifications = () => {
    updateNotifications.mutate({ 
      data: { 
        emailAlerts, 
        alertOnOffline, 
        alertOnRecovery, 
        alertEmail: alertEmail || null 
      } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetNotificationSettingsQueryKey() });
        toast({ title: "Notification settings updated" });
      },
      onError: () => toast({ title: "Failed to update settings", variant: "destructive" })
    });
  };

  return (
    <Layout>
      <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Settings</h1>
          <p className="text-slate-400 text-sm mt-1">Manage your account and preferences</p>
        </div>

        <div className="grid gap-8">
          <Card className="bg-[#0f172a] border-slate-800">
            <CardHeader className="border-b border-slate-800 bg-[#1e293b]/30">
              <CardTitle className="text-white flex items-center gap-2 text-lg">
                <User className="h-5 w-5 text-emerald-500" />
                Profile Information
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {profileLoading ? <Skeleton className="h-20 w-full bg-slate-800" /> : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label className="text-slate-200">Email Address</Label>
                      <Input 
                        value={profile?.email || ""} 
                        disabled 
                        className="bg-[#020617] border-slate-800 text-slate-400 cursor-not-allowed" 
                      />
                      <p className="text-xs text-slate-500">Email is managed by Clerk Auth</p>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-slate-200">Display Name</Label>
                      <Input 
                        value={displayName} 
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. John Doe"
                        className="bg-[#020617] border-slate-700 text-white focus-visible:ring-emerald-500" 
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-slate-800 border-slate-700 text-slate-400 uppercase tracking-wide text-xs">
                      Role: {profile?.role}
                    </Badge>
                  </div>
                </>
              )}
            </CardContent>
            <CardFooter className="border-t border-slate-800 p-4 bg-[#020617]/50 flex justify-end">
              <Button 
                onClick={handleSaveProfile} 
                disabled={updateProfile.isPending || profileLoading}
                className="bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                {updateProfile.isPending ? "Saving..." : "Save Profile"}
              </Button>
            </CardFooter>
          </Card>

          <Card className="bg-[#0f172a] border-slate-800">
            <CardHeader className="border-b border-slate-800 bg-[#1e293b]/30">
              <CardTitle className="text-white flex items-center gap-2 text-lg">
                <Bell className="h-5 w-5 text-emerald-500" />
                Notification Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {notificationsLoading ? <Skeleton className="h-48 w-full bg-slate-800" /> : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base text-white">Master Email Switch</Label>
                      <p className="text-sm text-slate-400">Enable or disable all email notifications</p>
                    </div>
                    <Switch 
                      checked={emailAlerts} 
                      onCheckedChange={setEmailAlerts} 
                      className="data-[state=checked]:bg-emerald-500"
                    />
                  </div>
                  
                  <div className="w-full h-px bg-slate-800" />
                  
                  <div className="space-y-4 opacity-100 transition-opacity" style={{ opacity: emailAlerts ? 1 : 0.5 }}>
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label className="text-slate-200">Alert on Offline</Label>
                        <p className="text-xs text-slate-400">Receive an email when a host goes down</p>
                      </div>
                      <Switch 
                        checked={alertOnOffline} 
                        onCheckedChange={setAlertOnOffline}
                        disabled={!emailAlerts}
                        className="data-[state=checked]:bg-emerald-500"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label className="text-slate-200">Alert on Recovery</Label>
                        <p className="text-xs text-slate-400">Receive an email when a host comes back online</p>
                      </div>
                      <Switch 
                        checked={alertOnRecovery} 
                        onCheckedChange={setAlertOnRecovery}
                        disabled={!emailAlerts}
                        className="data-[state=checked]:bg-emerald-500"
                      />
                    </div>

                    <div className="space-y-2 pt-2">
                      <Label className="text-slate-200">Default Alert Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                        <Input 
                          type="email"
                          placeholder="Leave blank to use account email"
                          value={alertEmail}
                          onChange={(e) => setAlertEmail(e.target.value)}
                          disabled={!emailAlerts}
                          className="pl-9 bg-[#020617] border-slate-700 text-white focus-visible:ring-emerald-500"
                        />
                      </div>
                      <p className="text-xs text-slate-500">Alerts will be sent here unless overridden at the host level.</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
            <CardFooter className="border-t border-slate-800 p-4 bg-[#020617]/50 flex justify-end">
              <Button 
                onClick={handleSaveNotifications} 
                disabled={updateNotifications.isPending || notificationsLoading}
                className="bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                {updateNotifications.isPending ? "Saving..." : "Save Preferences"}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
