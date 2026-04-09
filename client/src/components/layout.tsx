import { type ComponentType, type PropsWithChildren } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Github, Linkedin, LogOut, Mail } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export function Layout({ children }: PropsWithChildren) {
  const [location] = useLocation();
  const { user, isLoading } = useAuth();
  const userName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "Owner";

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-8rem] top-20 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl" />
        <div className="absolute right-[-6rem] top-40 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
      </div>

      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/70 backdrop-blur-md">
        <div className="container flex h-20 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground shadow-glow">
              P
            </div>
            <div>
              <p className="font-heading text-lg font-semibold">Portfolio</p>
              <p className="text-xs text-muted-foreground">Achievement Vault</p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <Link href="/admin">
                  <Button variant={location === "/admin" ? "default" : "outline"} className="hidden sm:inline-flex">
                    Dashboard
                  </Button>
                </Link>
                <span className="hidden text-sm text-muted-foreground md:inline">{userName}</span>
                <Button asChild variant="ghost" size="icon" aria-label="Logout">
                  <a href="/api/logout">
                    <LogOut className="h-4 w-4" />
                  </a>
                </Button>
              </>
            ) : isLoading ? (
              <div className="h-10 w-28 animate-pulse rounded-full bg-muted/80" />
            ) : (
              <Button asChild>
                <a href="/api/login">Owner Login</a>
              </Button>
            )}
          </div>
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.main
          key={location}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="container relative z-10 py-10 md:py-14"
        >
          {children}
        </motion.main>
      </AnimatePresence>

      <footer className="border-t border-border/40 bg-background/60">
        <div className="container flex flex-col gap-4 py-6 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <p>(c) 2026 Professional Portfolio. All rights reserved.</p>
            <p>Made by Akansha Shukla</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <SocialLink href="https://linkedin.com/in/akansha-shukla-analyst" label="LinkedIn" icon={Linkedin} />
            <SocialLink href="https://github.com/Akansha-dev-alt-svg" label="GitHub" icon={Github} />
            <SocialLink href="mailto:shuklajyoti223@gmail.com" label="Email" icon={Mail} />
          </div>
        </div>
      </footer>
    </div>
  );
}

function SocialLink({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn("inline-flex items-center gap-2 transition-colors hover:text-primary")}
    >
      <Icon className="h-4 w-4" />
      {label}
    </a>
  );
}
