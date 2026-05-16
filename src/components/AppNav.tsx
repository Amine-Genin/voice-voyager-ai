import { Link } from "@tanstack/react-router";
import { Home, Mic, Wind, Sparkles, Swords, Wand2 } from "lucide-react";
import mascot from "@/assets/mascot.png";

const items = [
  { to: "/enfant", label: "Accueil", icon: Home },
  { to: "/jouer", label: "Jouer", icon: Mic },
  { to: "/respiration", label: "Respirer", icon: Wind },
  { to: "/foxychat", label: "Foxychat", icon: Sparkles },
  { to: "/duel", label: "Duel", icon: Swords },
  { to: "/sortileges", label: "Sorts", icon: Wand2 },
  { to: "/mon-profil", label: "Mon profil", icon: Home },
] as const;

export function AppNav() {
  return (
    <header className="sticky top-0 z-30 backdrop-blur-md bg-background/70 border-b border-border">
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between gap-4">
        <Link to="/enfant" className="flex items-center gap-2 group">
          <img src={mascot} alt="Foxy mascotte" className="h-10 w-10 rounded-full bg-primary/20 p-1 group-hover:scale-110 transition-transform" />
          <span className="font-display font-bold text-lg">Parlami</span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          {items.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to}
              className="px-3 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors flex items-center gap-1.5"
              activeProps={{ className: "!bg-primary !text-primary-foreground" }}>
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
