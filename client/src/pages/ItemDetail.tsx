import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeft, Calendar, ExternalLink, Tag } from "lucide-react";
import { Link, useParams } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, getObjectPreviewUrl } from "@/lib/api";
import { formatDisplayDate, itemTypeMeta } from "@/lib/items";
import type { ItemDto } from "../../../shared/routes";

const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp"];

export default function ItemDetail() {
  const params = useParams();
  const itemId = Number(params.id);
  const itemQuery = useQuery({
    queryKey: ["item", itemId],
    queryFn: () => apiRequest<ItemDto>(`/api/items/${itemId}`),
    enabled: Number.isFinite(itemId),
  });

  const previewUrl = getObjectPreviewUrl(itemQuery.data?.fileUrl);
  const isImage = useMemo(() => {
    const fileUrl = itemQuery.data?.fileUrl?.toLowerCase() ?? "";
    return imageExtensions.some((extension) => fileUrl.endsWith(extension));
  }, [itemQuery.data?.fileUrl]);

  if (itemQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-64 w-full rounded-[2rem]" />
      </div>
    );
  }

  if (itemQuery.isError || !itemQuery.data) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardContent className="space-y-5 p-10 text-center">
          <h1 className="font-heading text-3xl font-semibold">This item isn&apos;t available</h1>
          <p className="text-muted-foreground">
            It may be private, removed, or the link may no longer be valid.
          </p>
          <Button asChild>
            <Link href="/">Return Home</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const item = itemQuery.data;
  const meta = itemTypeMeta[item.type];
  const Icon = meta.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-8"
    >
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-primary">
        <ArrowLeft className="h-4 w-4" />
        Back to Portfolio
      </Link>

      <section className="space-y-6 rounded-[2rem] border border-border/50 bg-white/75 p-8 shadow-sm backdrop-blur-xl dark:bg-card/75">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="outline" className="gap-2">
            <Icon className="h-3.5 w-3.5" />
            {meta.label}
          </Badge>
          <Badge variant="secondary" className="gap-2">
            <Calendar className="h-3.5 w-3.5" />
            {formatDisplayDate(item.date, item.createdAt)}
          </Badge>
        </div>

        <div className="space-y-4">
          <h1 className="font-heading text-4xl font-bold tracking-tight">{item.title}</h1>
          {item.tags.length ? (
            <div className="flex flex-wrap gap-2">
              {item.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-1.5">
                  <Tag className="h-3 w-3" />
                  {tag}
                </Badge>
              ))}
            </div>
          ) : null}
          {item.description ? (
            <div className="max-w-4xl rounded-[1.5rem] border border-border/60 bg-background/70 p-5 text-sm leading-7 text-muted-foreground">
              {item.description}
            </div>
          ) : null}
        </div>

        {(item.linkUrl || previewUrl) ? (
          <div className="flex flex-wrap gap-3">
            {item.linkUrl ? (
              <Button asChild>
                <a href={item.linkUrl} target="_blank" rel="noreferrer">
                  Visit Link
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            ) : null}
            {previewUrl ? (
              <Button asChild variant="outline">
                <a href={previewUrl} target="_blank" rel="noreferrer">
                  Open in New Tab
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            ) : null}
          </div>
        ) : null}
      </section>

      {previewUrl ? (
        <section className="space-y-4">
          <h2 className="font-heading text-2xl font-semibold">Attachment Preview</h2>
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              {isImage ? (
                <img src={previewUrl} alt={item.title} className="max-h-[900px] w-full object-contain bg-slate-50 dark:bg-slate-950" />
              ) : (
                <iframe src={previewUrl} title={item.title} className="min-h-[600px] w-full bg-white" />
              )}
            </CardContent>
          </Card>
        </section>
      ) : null}
    </motion.div>
  );
}
