import { motion } from "framer-motion";
import { Calendar, Tag } from "lucide-react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDisplayDate, itemTypeMeta } from "@/lib/items";
import type { ItemDto } from "../../../shared/routes";

type ItemCardProps = {
  item: ItemDto;
  index: number;
};

export function ItemCard({ item, index }: ItemCardProps) {
  const [, navigate] = useLocation();
  const meta = itemTypeMeta[item.type];
  const Icon = meta.icon;
  const visibleTags = item.tags.slice(0, 3);
  const hiddenCount = Math.max(0, item.tags.length - visibleTags.length);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06 }}
    >
      <Card
        onDoubleClick={() => navigate(`/item/${item.id}`)}
        className="group relative h-full cursor-pointer overflow-hidden border-border/70 bg-white/75 transition-all duration-300 hover:border-primary/40 hover:shadow-glow dark:bg-card/80"
      >
        <div className={`absolute inset-x-0 top-0 h-28 bg-gradient-to-br ${meta.accent}`} />
        <CardContent className="relative flex h-full flex-col gap-5 p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-background/85 p-3 shadow-sm">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <Badge variant="outline">{meta.label}</Badge>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              <span>{formatDisplayDate(item.date, item.createdAt)}</span>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-heading text-xl font-semibold transition-colors group-hover:text-primary">{item.title}</h3>
            <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
              {item.description || "A focused snapshot of this milestone, impact, and the work behind it."}
            </p>
          </div>

          <div className="mt-auto flex flex-wrap gap-2">
            {visibleTags.map((tag) => (
              <Badge key={tag} variant="secondary" className="rounded-full">
                <Tag className="h-3 w-3" />
                {tag}
              </Badge>
            ))}
            {hiddenCount > 0 ? <Badge variant="muted">+{hiddenCount} more</Badge> : null}
          </div>

          <p className="pt-2 text-xs italic text-muted-foreground/80 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            Double click to view details
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}
