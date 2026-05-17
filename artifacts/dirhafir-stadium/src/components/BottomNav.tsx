import { Link, useLocation } from "wouter";
import { Home, Calendar, CalendarCheck, UserCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function BottomNav() {
  const [location] = useLocation();
  const { user } = useAuth();

  const links = [
    { href: "/home",     icon: Home,          label: "الرئيسية" },
    { href: "/book",     icon: CalendarCheck, label: "حجز جديد" },
    { href: "/schedule", icon: Calendar,      label: "الجدول"   },
    { href: "/profile",  icon: UserCircle,    label: "حسابي" },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-t border-white/10 pb-safe">
      <nav className="flex justify-around items-center h-16 px-4">
        {links.map(({ href, icon: Icon, label }) => {
          const isActive = location === href;
          return (
            <Link key={href} href={href} className="flex-1">
              <div
                className={`flex flex-col items-center justify-center h-full w-full gap-1 transition-colors duration-200 ${
                  isActive ? "text-primary" : "text-muted-foreground hover:text-white"
                }`}
                data-testid={`nav-${href.replace("/", "")}`}
              >
                <Icon size={20} />
                <span className="text-[10px] font-medium truncate max-w-[52px] text-center">{label}</span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
