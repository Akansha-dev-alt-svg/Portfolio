import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { AlertCircle } from "lucide-react";
import { upsertItemSchema, type ItemDto, type UpsertItemInput } from "../../../shared/routes";
import { itemTypeValues } from "../../../shared/routes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ObjectUploader } from "@/components/ObjectUploader";
import { itemTypeMeta } from "@/lib/items";

type ItemFormValues = {
  title: string;
  type: UpsertItemInput["type"];
  date: string;
  description: string;
  tags: string;
  linkUrl: string;
  fileUrl: string;
  isPublic: boolean;
};

type ItemFormProps = {
  initialItem?: ItemDto | null;
  onCancel: () => void;
  onSubmit: (value: UpsertItemInput) => Promise<void>;
  isSubmitting?: boolean;
};

function toFormValues(item?: ItemDto | null): ItemFormValues {
  return {
    title: item?.title ?? "",
    type: item?.type ?? "project",
    date: item?.date ?? "",
    description: item?.description ?? "",
    tags: item?.tags?.join(", ") ?? "",
    linkUrl: item?.linkUrl ?? "",
    fileUrl: item?.fileUrl ?? "",
    isPublic: item?.isPublic ?? true,
  };
}

export function ItemForm({ initialItem, onCancel, onSubmit, isSubmitting = false }: ItemFormProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const defaultValues = useMemo(() => toFormValues(initialItem), [initialItem]);

  const {
    register,
    setValue,
    handleSubmit,
    watch,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<ItemFormValues>({
    defaultValues,
  });

  useEffect(() => {
    register("type");
    register("fileUrl");
    register("isPublic");
  }, [register]);

  useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  const currentFile = watch("fileUrl");
  const currentType = watch("type");
  const errorMessages = [
    ...Object.values(errors)
      .map((entry) => entry?.message)
      .filter(Boolean),
    submitError,
  ].filter(Boolean) as string[];

  return (
    <form
      className="space-y-6"
      onSubmit={handleSubmit(async (values) => {
        setSubmitError(null);
        try {
          clearErrors();
          const payload = upsertItemSchema.safeParse({
            title: values.title,
            type: values.type,
            date: values.date,
            description: values.description,
            tags: values.tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean),
            linkUrl: values.linkUrl,
            fileUrl: values.fileUrl,
            isPublic: values.isPublic,
          });

          if (!payload.success) {
            const flattened = payload.error.flatten().fieldErrors;
            Object.entries(flattened).forEach(([field, messages]) => {
              if (messages?.[0]) {
                setError(field as keyof ItemFormValues, { type: "manual", message: messages[0] });
              }
            });

            return;
          }

          await onSubmit(payload.data);
        } catch (error) {
          setSubmitError(error instanceof Error ? error.message : "Unable to save item.");
        }
      })}
    >
      {errorMessages.length ? (
        <div className="rounded-[1.25rem] border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <div className="mb-2 flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4" />
            Please fix the following issues
          </div>
          <ul className="space-y-1">
            {errorMessages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" placeholder="Senior frontend case study" {...register("title", { required: "Title is required." })} />
        </div>

        <div className="space-y-2">
          <Label>Type</Label>
          <Select value={currentType} onValueChange={(value) => setValue("type", value as ItemFormValues["type"], { shouldValidate: true })}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a type" />
            </SelectTrigger>
            <SelectContent>
              {itemTypeValues.map((value) => (
                <SelectItem key={value} value={value}>
                  {itemTypeMeta[value].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="date">Date / Timeline</Label>
          <Input id="date" placeholder="Jan 2023 or 2020 - 2024" {...register("date")} />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" className="resize-none" placeholder="What makes this achievement meaningful?" {...register("description")} />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="tags">Tags</Label>
          <Input id="tags" placeholder="React, TypeScript, Analytics" {...register("tags")} />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="linkUrl">External Link</Label>
          <Input id="linkUrl" type="url" placeholder="https://github.com/..." {...register("linkUrl")} />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label>File Attachment</Label>
          <ObjectUploader
            value={currentFile}
            onUploadStateChange={setIsUploading}
            onUploaded={(objectPath) => setValue("fileUrl", objectPath, { shouldValidate: true })}
          />
        </div>

        <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-border/60 bg-muted/30 px-4 py-4 md:col-span-2">
          <div className="space-y-1">
            <p className="text-sm font-medium">Public Visibility</p>
            <p className="text-sm text-muted-foreground">Show this item on your public portfolio page.</p>
          </div>
          <Switch checked={watch("isPublic")} onCheckedChange={(checked) => setValue("isPublic", checked, { shouldValidate: true })} />
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isUploading || isSubmitting}>
          {isSubmitting ? "Saving..." : "Save Item"}
        </Button>
      </div>
    </form>
  );
}
