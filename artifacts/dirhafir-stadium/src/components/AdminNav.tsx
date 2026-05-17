import { Link, useLocation } from "wouter";
import { Home, Calendar, CalendarCheck, BarChart2, Shield } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function AdminNav() {
  const [location] = useLocation();
  const { user, canDo } = useAuth();

  const isMainAdmin = user?.role === "admin";
  const showStats   = isMainAdmin || canDo("viewStats");

  const links = [
    { href: "/home",       icon: Home,          label: "الرئيسية",  show: true          },
    { href: "/book",       icon: CalendarCheck, label: "حجز جديد", show: isMainAdmin || canDo("editCancel") },
    { href: "/schedule",   icon: Calendar,      label: "الجدول",    show: true          },
    { href: "/stats",      icon: BarChart2,     label: "إحصائيات", show: showStats     },
    { href: "/sub-admins", icon: Shield,        label: "المشرفون",  show: isMainAdmin   },
  ].filter(l => l.show);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-t border-white/10 pb-safe">
      <nav className="flex justify-around items-center h-16 px-2">
        {links.map(({ href, icon: Icon, label }) => {
          const isActive = location === href;
          return (
            <Link key={href} href={href} className="flex-1">
              <div className={`flex flex-col items-center justify-center h-full w-full gap-1 transition-colors duration-200 ${isActive ? "text-yellow-400" : "text-muted-foreground hover:text-white"}`}
                data-testid={`admin-nav-${href.replace("/", "")}`}>
                <Icon size={19} />
                <span className="text-[9px] font-medium">{label}</span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
