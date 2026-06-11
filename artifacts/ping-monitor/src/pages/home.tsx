import React from "react";
import { Link } from "wouter";
import { Activity, Shield, Zap, Globe, Bell, LineChart, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Home() {
  return (
    <div className="min-h-screen bg-[#020617] text-slate-50 font-sans selection:bg-emerald-500/30">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-[#0f172a]/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={`${basePath}/logo.svg`} alt="Ping Monitor" className="h-8 w-8" />
            <span className="font-bold text-xl tracking-tight text-white">Ping Monitor</span>
          </div>
          <div className="hidden md:flex space-x-8 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-white transition-colors">How it Works</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/sign-in">
              <Button variant="ghost" className="text-slate-300 hover:text-white hover:bg-slate-800">Sign In</Button>
            </Link>
            <Link href="/sign-up">
              <Button className="bg-emerald-600 hover:bg-emerald-500 text-white border-0">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 md:pt-48 md:pb-32 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_center,_var(--tw-gradient-stops))] from-emerald-900/20 via-[#020617] to-[#020617] -z-10" />
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-sm font-medium mb-8 border border-emerald-500/20">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Know before your customers do
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white mb-8 leading-tight">
            Infrastructure monitoring <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
              without the noise.
            </span>
          </h1>
          <p className="text-xl text-slate-400 mb-10 max-w-2xl mx-auto leading-relaxed">
            Monitor domains, APIs, SSL certificates, and servers with precision. 
            Get instant alerts when things go wrong. A cockpit for serious engineering teams.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link href="/sign-up">
              <Button size="lg" className="bg-emerald-600 hover:bg-emerald-500 text-white w-full sm:w-auto text-lg h-14 px-8">
                Start Monitoring Free
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button size="lg" variant="outline" className="border-slate-700 bg-slate-800/50 hover:bg-slate-800 text-white w-full sm:w-auto text-lg h-14 px-8">
                View Live Demo
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Dashboard Preview */}
      <section className="px-4 pb-24">
        <div className="max-w-6xl mx-auto">
          <div className="rounded-xl overflow-hidden border border-slate-800 shadow-2xl shadow-emerald-900/10 bg-[#0f172a]">
            {/* Mock Dashboard Header */}
            <div className="h-12 border-b border-slate-800 bg-[#0f172a] flex items-center px-4 gap-2">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-slate-700"></div>
                <div className="w-3 h-3 rounded-full bg-slate-700"></div>
                <div className="w-3 h-3 rounded-full bg-slate-700"></div>
              </div>
            </div>
            {/* Mock Content */}
            <div className="p-8 bg-[#020617]">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-[#0f172a] p-6 rounded-lg border border-slate-800">
                  <div className="text-slate-400 text-sm font-medium mb-2">Uptime (30d)</div>
                  <div className="text-3xl font-bold text-white">99.99%</div>
                </div>
                <div className="bg-[#0f172a] p-6 rounded-lg border border-emerald-900/30">
                  <div className="text-slate-400 text-sm font-medium mb-2">Active Hosts</div>
                  <div className="text-3xl font-bold text-emerald-400">42 <span className="text-lg text-emerald-500/50">/ 50</span></div>
                </div>
                <div className="bg-[#0f172a] p-6 rounded-lg border border-slate-800">
                  <div className="text-slate-400 text-sm font-medium mb-2">Avg Response Time</div>
                  <div className="text-3xl font-bold text-white">124<span className="text-lg text-slate-500">ms</span></div>
                </div>
              </div>
              <div className="space-y-4">
                {[
                  { name: "api.production.com", status: "Online", time: "42ms" },
                  { name: "auth-service-eu", status: "Online", time: "118ms" },
                  { name: "database-replica-1", status: "Online", time: "8ms" },
                ].map((host, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-[#0f172a] rounded-lg border border-slate-800">
                    <div className="flex items-center gap-4">
                      <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                      <span className="text-slate-200 font-mono text-sm">{host.name}</span>
                    </div>
                    <div className="flex items-center gap-6">
                      <span className="text-slate-400 text-sm">{host.time}</span>
                      <span className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 text-xs font-medium">Online</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-[#0f172a]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Everything you need to sleep well</h2>
            <p className="text-slate-400 text-lg">Comprehensive monitoring across your entire stack.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard 
              icon={Globe}
              title="HTTP & Website Checks"
              description="Monitor response times, status codes, and body content for your web properties."
            />
            <FeatureCard 
              icon={Activity}
              title="API Monitoring"
              description="Verify complex API endpoints, headers, and specific JSON response structures."
            />
            <FeatureCard 
              icon={Shield}
              title="SSL Certificate Tracking"
              description="Get alerted days before your SSL certificates expire so you never miss a renewal."
            />
            <FeatureCard 
              icon={Zap}
              title="Ping & Port Checks"
              description="Ensure servers, databases, and internal services are responsive at the network layer."
            />
            <FeatureCard 
              icon={Bell}
              title="Instant Alerting"
              description="Receive notifications via email immediately when a host goes down or recovers."
            />
            <FeatureCard 
              icon={LineChart}
              title="Detailed Analytics"
              description="Track historical uptime, response time trends, and generate custom SLA reports."
            />
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 bg-[#020617]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Simple, transparent pricing</h2>
            <p className="text-slate-400 text-lg">Start for free, upgrade when you need more power.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Free */}
            <div className="bg-[#0f172a] rounded-2xl p-8 border border-slate-800">
              <div className="text-xl font-bold text-white mb-2">Free</div>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-extrabold text-white">₹0</span>
                <span className="text-slate-400">/mo</span>
              </div>
              <ul className="space-y-4 mb-8 text-slate-300">
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> Up to 10 monitors</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> 5 minute intervals</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> Email alerts</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> 7 days history</li>
              </ul>
              <Link href="/sign-up">
                <Button variant="outline" className="w-full border-slate-700 hover:bg-slate-800 text-white">Sign Up Free</Button>
              </Link>
            </div>
            
            {/* Pro */}
            <div className="bg-[#0f172a] rounded-2xl p-8 border-2 border-emerald-500 relative transform md:-translate-y-4">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-emerald-500 text-emerald-950 font-bold px-3 py-1 rounded-full text-xs uppercase tracking-wider">
                MOST POPULAR
              </div>
              <div className="text-xl font-bold text-white mb-2">Pro</div>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-extrabold text-white">₹500</span>
                <span className="text-slate-400">/mo</span>
              </div>
              <ul className="space-y-4 mb-8 text-slate-300">
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> Up to 50 monitors</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> 1 minute intervals</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> Advanced alerting</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> 90 days history</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> API access</li>
              </ul>
              <Link href="/sign-up">
                <Button className="w-full bg-emerald-600 hover:bg-emerald-500 text-white">Get Pro</Button>
              </Link>
            </div>
            
            {/* Business */}
            <div className="bg-[#0f172a] rounded-2xl p-8 border border-slate-800">
              <div className="text-xl font-bold text-white mb-2">Business</div>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-extrabold text-white">₹1000</span>
                <span className="text-slate-400">/mo</span>
              </div>
              <ul className="space-y-4 mb-8 text-slate-300">
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> Up to 100 monitors</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> 30 second intervals</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> Status pages</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> 1 year history</li>
                <li className="flex items-center gap-3"><ChevronRight className="w-4 h-4 text-emerald-500" /> Team members</li>
              </ul>
              <Link href="/sign-up">
                <Button variant="outline" className="w-full border-slate-700 hover:bg-slate-800 text-white">Get Business</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-[#0f172a] border-t border-slate-800">
        <div className="max-w-4xl mx-auto text-center px-4">
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">Ready to stop guessing?</h2>
          <p className="text-xl text-slate-400 mb-10">
            Join thousands of developers who trust Ping Monitor to keep their systems online.
          </p>
          <Link href="/sign-up">
            <Button size="lg" className="bg-emerald-600 hover:bg-emerald-500 text-white text-lg h-14 px-10">
              Create Your Free Account
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#020617] border-t border-slate-800 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <img src={`${basePath}/logo.svg`} alt="Ping Monitor" className="h-6 w-6 grayscale opacity-50" />
            <span className="font-semibold text-slate-500">Ping Monitor</span>
          </div>
          <div className="text-slate-500 text-sm">
            © {new Date().getFullYear()} Ping Monitor. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description }: { icon: any, title: string, description: string }) {
  return (
    <div className="p-6 rounded-xl bg-[#020617] border border-slate-800 hover:border-emerald-500/30 transition-colors group">
      <div className="w-12 h-12 rounded-lg bg-[#0f172a] border border-slate-800 flex items-center justify-center mb-6 group-hover:bg-emerald-500/10 group-hover:border-emerald-500/30 transition-colors">
        <Icon className="w-6 h-6 text-emerald-400" />
      </div>
      <h3 className="text-xl font-bold text-white mb-3">{title}</h3>
      <p className="text-slate-400 leading-relaxed">
        {description}
      </p>
    </div>
  );
}
