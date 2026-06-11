import React from "react";
import { Link, useLocation } from "wouter";
import { Activity, Server, AlertTriangle, FileText, CreditCard, Settings, Shield, Bot, LogOut, Menu } from "lucide-react";
import { useUser, useClerk } from "@clerk/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: Activity },
  { href: "/hosts", label: "Hosts", icon: Server },
  { href: "/incidents", label: "Incidents", icon: AlertTriangle },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/ai", label: "AI Assistant", icon: Bot },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user } = useUser();
  const { signOut } = useClerk();

  const handleSignOut = () => {
    signOut({ redirectUrl: basePath || "/" });
  };

  const NavLinks = () => (
    <div className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = location === item.href || location.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href}>
            <div
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-colors ${
                isActive
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </div>
          </Link>
        );
      })}
      
      {/* Assuming role is stored in publicMetadata */}
      {user?.publicMetadata?.role === "admin" && (
        <Link href="/admin">
          <div
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-colors ${
              location === "/admin" || location.startsWith("/admin/")
                ? "bg-primary/10 text-primary font-medium"
                : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            }`}
          >
            <Shield className="h-5 w-5" />
            <span>Admin</span>
          </div>
        </Link>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex text-slate-50 font-sans">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex w-64 flex-col bg-[#0f172a] border-r border-slate-800 z-10">
        <div className="h-16 flex items-center px-6 border-b border-slate-800 shrink-0">
          <Link href="/dashboard">
            <div className="flex items-center gap-2 cursor-pointer">
              <img src={`${basePath}/logo.svg`} alt="Ping Monitor Logo" className="h-8 w-8" />
              <span className="font-bold text-lg tracking-tight text-white">Ping Monitor</span>
            </div>
          </Link>
        </div>
        
        <ScrollArea className="flex-1 py-4 px-3">
          <NavLinks />
        </ScrollArea>
        
        <div className="p-4 border-t border-slate-800 shrink-0">
          <div className="flex items-center gap-3 mb-4 px-2">
            <Avatar className="h-9 w-9 bg-slate-800 border border-slate-700">
              <AvatarImage src={user?.imageUrl} />
              <AvatarFallback className="bg-slate-800 text-slate-300">
                {user?.firstName?.charAt(0) || user?.emailAddresses[0]?.emailAddress?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {user?.fullName || "User"}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {user?.emailAddresses[0]?.emailAddress}
              </p>
            </div>
          </div>
          <Button 
            variant="outline" 
            className="w-full justify-start text-slate-400 border-slate-700 bg-transparent hover:bg-slate-800 hover:text-white"
            onClick={handleSignOut}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="md:hidden h-16 flex items-center justify-between px-4 border-b border-slate-800 bg-[#0f172a] shrink-0">
          <Link href="/dashboard">
            <div className="flex items-center gap-2 cursor-pointer">
              <img src={`${basePath}/logo.svg`} alt="Ping Monitor Logo" className="h-8 w-8" />
              <span className="font-bold text-lg tracking-tight text-white">Ping Monitor</span>
            </div>
          </Link>
          
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-slate-300 hover:text-white hover:bg-slate-800">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-[#0f172a] border-slate-800 p-0 flex flex-col">
              <div className="h-16 flex items-center px-6 border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-2">
                  <img src={`${basePath}/logo.svg`} alt="Ping Monitor Logo" className="h-8 w-8" />
                  <span className="font-bold text-lg tracking-tight text-white">Ping Monitor</span>
                </div>
              </div>
              <ScrollArea className="flex-1 py-4 px-3">
                <NavLinks />
              </ScrollArea>
              <div className="p-4 border-t border-slate-800 shrink-0">
                <div className="flex items-center gap-3 mb-4 px-2">
                  <Avatar className="h-9 w-9 bg-slate-800 border border-slate-700">
                    <AvatarImage src={user?.imageUrl} />
                    <AvatarFallback className="bg-slate-800 text-slate-300">
                      {user?.firstName?.charAt(0) || user?.emailAddresses[0]?.emailAddress?.charAt(0) || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {user?.fullName || "User"}
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      {user?.emailAddresses[0]?.emailAddress}
                    </p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  className="w-full justify-start text-slate-400 border-slate-700 bg-transparent hover:bg-slate-800 hover:text-white"
                  onClick={handleSignOut}
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-[#020617]">
          {children}
        </main>
      </div>
    </div>
  );
}
