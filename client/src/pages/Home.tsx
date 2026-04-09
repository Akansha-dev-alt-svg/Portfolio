import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { BriefcaseBusiness, FileText, FolderKanban, Layers3 } from "lucide-react";
import { ItemCard } from "@/components/item-card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api";
import type { ItemDto } from "../../../shared/routes";

const filters = [
  { id: "all", label: "All", icon: Layers3 },
  { id: "project", label: "Projects", icon: FolderKanban },
  { id: "certificate", label: "Certificates", icon: BriefcaseBusiness },
  { id: "resume", label: "Resumes", icon: FileText },
] as const;

export default function Home() {
  const [activeFilter, setActiveFilter] = useState<(typeof filters)[number]["id"]>("all");
  const itemsQuery = useQuery({
    queryKey: ["items", "public"],
    queryFn: () => apiRequest<ItemDto[]>("/api/items?public=true"),
  });

  const filteredItems = useMemo(() => {
    const items = itemsQuery.data ?? [];
    if (activeFilter === "all") return items;
    return items.filter((item) => item.type === activeFilter);
  }, [activeFilter, itemsQuery.data]);

  return (
    <div className="space-y-10 md:space-y-14">
      <section className="relative overflow-hidden rounded-[2rem] border border-border/50 bg-white/70 p-8 shadow-sm backdrop-blur-xl dark:bg-card/70 md:p-12">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.18),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(56,189,248,0.18),transparent_32%)]" />
        <div className="relative max-w-3xl space-y-6">
          <Badge className="w-fit rounded-full bg-white/70 text-primary backdrop-blur">Portfolio Achievement Vault</Badge>
          <div className="space-y-4">
            <h1 className="font-heading text-4xl font-bold tracking-tight text-transparent sm:text-5xl lg:text-6xl bg-gradient-to-r from-indigo-600 via-blue-500 to-cyan-500 bg-clip-text">
              My Professional Journey
            </h1>
            <p className="max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-300 md:text-lg">
              Welcome to my digital portfolio. Here you'll find a curated collection of my projects, certifications, and professional achievements.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-wrap gap-3">
          {filters.map((filter) => {
            const Icon = filter.icon;
            const isActive = activeFilter === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActiveFilter(filter.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "border-primary bg-primary text-primary-foreground shadow-glow"
                    : "border-border/60 bg-background/70 text-foreground hover:border-primary/40 hover:text-primary"
                }`}
              >
                <Icon className="h-4 w-4" />
                {filter.label}
              </button>
            );
          })}
        </div>

        {itemsQuery.isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="space-y-4 rounded-[1.5rem] border border-border/60 bg-card/80 p-6">
                <Skeleton className="h-16 w-full rounded-2xl" />
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-20 w-full" />
                <div className="flex gap-2">
                  <Skeleton className="h-7 w-20 rounded-full" />
                  <Skeleton className="h-7 w-16 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredItems.length ? (
          <motion.div layout className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredItems.map((item, index) => (
              <ItemCard key={item.id} item={item} index={index} />
            ))}
          </motion.div>
        ) : (
          <div className="rounded-[1.75rem] border border-dashed border-border/70 bg-muted/20 px-6 py-16 text-center text-muted-foreground">
            No items found in this category
          </div>
        )}
      </section>
    </div>
  );
}
