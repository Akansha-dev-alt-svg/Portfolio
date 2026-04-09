import { useRef, useState, type ChangeEvent } from "react";
import { CheckCircle2, Loader2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";
import type { UploadResponse } from "../../../shared/routes";

type ObjectUploaderProps = {
  value?: string | null;
  onUploaded: (objectPath: string) => void;
  onUploadStateChange?: (uploading: boolean) => void;
};

export function ObjectUploader({ value, onUploaded, onUploadStateChange }: ObjectUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsUploading(true);
    onUploadStateChange?.(true);

    try {
      const { uploadURL, objectPath } = await apiRequest<UploadResponse>("/api/uploads/request-url", {
        method: "POST",
        body: JSON.stringify({
          name: file.name,
          size: file.size,
          contentType: file.type || "application/octet-stream",
        }),
      });

      const uploadResponse = await fetch(uploadURL, {
        method: "PUT",
        headers: {
          "Content-Type": file.type || "application/octet-stream",
        },
        body: file,
      });

      if (!uploadResponse.ok) {
        throw new Error("Direct upload failed.");
      }

      onUploaded(objectPath);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    } finally {
      setIsUploading(false);
      onUploadStateChange?.(false);
      event.target.value = "";
    }
  };

  return (
    <div className="space-y-3">
      <input ref={inputRef} type="file" className="hidden" onChange={handleFileSelect} />
      <Button
        type="button"
        variant="outline"
        className="w-full justify-center rounded-2xl border-dashed"
        onClick={() => inputRef.current?.click()}
        disabled={isUploading}
      >
        {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : value ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <UploadCloud className="h-4 w-4" />}
        {isUploading ? "Uploading..." : value ? "File Uploaded" : "Upload File"}
      </Button>
      {value ? <p className="text-xs text-muted-foreground">{value}</p> : null}
      {error ? <p className="rounded-2xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
