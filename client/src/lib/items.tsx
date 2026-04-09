import type { LucideIcon } from "lucide-react";
import {
  Award,
  BriefcaseBusiness,
  FileBadge2,
  FileText,
  FolderKanban,
} from "lucide-react";
import { format } from "date-fns";
import type { ItemType } from "../../../shared/schema";

export const itemTypeMeta: Record<
  ItemType,
  { label: string; icon: LucideIcon; accent: string }
> = {
  certificate: { label: "Certificate", icon: Award, accent: "from-sky-500/20 to-cyan-500/10" },
  degree: { label: "Degree", icon: FileBadge2, accent: "from-indigo-500/20 to-blue-500/10" },
  project: { label: "Project", icon: FolderKanban, accent: "from-violet-500/20 to-fuchsia-500/10" },
  resume: { label: "Resume", icon: FileText, accent: "from-emerald-500/20 to-teal-500/10" },
  other: { label: "Other", icon: BriefcaseBusiness, accent: "from-amber-500/20 to-orange-500/10" },
};

export function formatDisplayDate(date?: string | null, createdAt?: string | Date) {
  if (date) {
    return date;
  }

  if (!createdAt) {
    return "Recently added";
  }

  return format(new Date(createdAt), "MMM yyyy");
}
