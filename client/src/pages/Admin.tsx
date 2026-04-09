import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Loader2, MoreHorizontal, Pencil, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ItemForm } from "@/components/ItemForm";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/api";
import { formatDisplayDate, itemTypeMeta } from "@/lib/items";
import type { ItemDto, UpsertItemInput } from "../../../shared/routes";

export default function Admin() {
  const queryClient = useQueryClient();
  const { user, isLoading: authLoading } = useAuth({ redirectOnGuest: true });
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ItemDto | null>(null);
  const [deletingItem, setDeletingItem] = useState<ItemDto | null>(null);

  const itemsQuery = useQuery({
    queryKey: ["items", "admin"],
    queryFn: () => apiRequest<ItemDto[]>("/api/items"),
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: (payload: UpsertItemInput) =>
      apiRequest<ItemDto>("/api/items", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["items"] });
      setIsCreateOpen(false);
      toast.success("Item created successfully.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpsertItemInput }) =>
      apiRequest<ItemDto>(`/api/items/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["items"] });
      setEditingItem(null);
      toast.success("Item updated successfully.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest<void>(`/api/items/${id}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["items"] });
      toast.success("Item deleted.");
      setDeletingItem(null);
    },
  });

  const items = useMemo(() => itemsQuery.data ?? [], [itemsQuery.data]);

  if (authLoading || itemsQuery.isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-9 w-9 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <h1 className="font-heading text-4xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage your portfolio content.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={async () => {
              await navigator.clipboard.writeText(`${window.location.origin}/`);
              toast.success("Public portfolio URL copied.");
            }}
          >
            <Share2 className="h-4 w-4" />
            Share Portfolio
          </Button>
          <Button onClick={() => setIsCreateOpen(true)}>Add New Item</Button>
        </div>
      </section>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Portfolio Items</CardTitle>
        </CardHeader>
        <CardContent>
          {items.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.title}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{itemTypeMeta[item.type].label}</Badge>
                    </TableCell>
                    <TableCell>
                      {item.isPublic ? (
                        <Badge variant="success" className="gap-1.5">
                          <Eye className="h-3.5 w-3.5" />
                          Public
                        </Badge>
                      ) : (
                        <Badge variant="muted" className="gap-1.5">
                          <EyeOff className="h-3.5 w-3.5" />
                          Private
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{formatDisplayDate(item.date, item.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditingItem(item)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeletingItem(item)}>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="rounded-[1.5rem] border border-dashed border-border/70 bg-muted/20 px-6 py-16 text-center text-muted-foreground">
              No items found. Create your first one!
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Item</DialogTitle>
            <DialogDescription>Create a new highlight for your public portfolio or private vault.</DialogDescription>
          </DialogHeader>
          <ItemForm
            onCancel={() => setIsCreateOpen(false)}
            onSubmit={async (payload) => {
              await createMutation.mutateAsync(payload);
            }}
            isSubmitting={createMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Item</DialogTitle>
            <DialogDescription>Update the details for this portfolio entry.</DialogDescription>
          </DialogHeader>
          <ItemForm
            initialItem={editingItem}
            onCancel={() => setEditingItem(null)}
            onSubmit={async (payload) => {
              if (!editingItem) return;
              await updateMutation.mutateAsync({ id: editingItem.id, payload });
            }}
            isSubmitting={updateMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deletingItem} onOpenChange={(open) => !open && setDeletingItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this item?</AlertDialogTitle>
            <AlertDialogDescription>
              This action removes the selected achievement from your vault. You can&apos;t undo it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deletingItem) return;
                await deleteMutation.mutateAsync(deletingItem.id);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
