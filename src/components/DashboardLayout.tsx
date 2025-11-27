import { ReactNode } from "react";
import { Shield, Activity, Map, AlertTriangle, Settings, Server } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { LiveIndicator } from "@/components/LiveIndicator";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Threat Monitor", href: "/", icon: Activity },
  { name: "Security Map", href: "/map", icon: Map },
  { name: "Analytics", href: "/analytics", icon: AlertTriangle },
  { name: "Device Health", href: "/devices", icon: Server },
  { name: "Incidents", href: "/incidents", icon: Shield },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-sidebar">
        <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-6">
          <Shield className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-lg font-bold text-sidebar-foreground">AI-IDS</h1>
            <p className="text-xs text-muted-foreground">City Defense</p>
          </div>
        </div>

        <nav className="space-y-1 p-4">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              activeClassName="bg-sidebar-accent text-primary"
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-4 left-4 right-4">
          <div className="rounded-lg border border-border bg-card p-3">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 animate-pulse rounded-full bg-success"></div>
              <span className="text-xs font-medium text-card-foreground">System Online</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">All services operational</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="border-b border-border bg-card/50 backdrop-blur-sm">
          <div className="flex h-16 items-center justify-between px-8">
            <h2 className="text-xl font-semibold text-foreground">City-Wide Security Operations</h2>
            <LiveIndicator />
          </div>
        </div>

        <div className="p-8">{children}</div>

        {/* Footer */}
        <footer className="border-t border-border bg-card/30 backdrop-blur-sm mt-auto">
          <div className="px-8 py-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Shield className="h-4 w-4 text-primary" />
                <span>AI-IDS © {new Date().getFullYear()} - City Defense Platform by ©Laila Alahaideb.</span>
              </div>
              <div className="flex items-center gap-6 text-muted-foreground">
                <a href="#" className="hover:text-foreground transition-colors">Documentation</a>
                <a href="#" className="hover:text-foreground transition-colors">Support</a>
                <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
