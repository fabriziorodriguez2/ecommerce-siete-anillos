"use client";

import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { uploadProductImageAction } from "@/modules/persistence/actions";

const MAX_FILES_PER_BATCH = 10;
const MAX_BYTES = 6 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

type UploadProgress = { done: number; total: number };

/**
 * Sube cada archivo en una llamada independiente: el límite de cuerpo de las Server Actions
 * (7 MB) admite una foto de hasta 6 MB por request. El servidor vuelve a validar todo.
 */
function ProductImageUploader({ productId }: { productId: string }) {
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  function upload() {
    const files = Array.from(inputRef.current?.files ?? []);
    if (!files.length) {
      setErrors(["Elegí al menos una fotografía."]);
      return;
    }
    if (files.length > MAX_FILES_PER_BATCH) {
      setErrors([`Podés subir hasta ${MAX_FILES_PER_BATCH} fotografías por vez.`]);
      return;
    }

    startTransition(async () => {
      const failures: string[] = [];
      setErrors([]);
      setProgress({ done: 0, total: files.length });
      for (const [index, file] of files.entries()) {
        if (!ACCEPTED_TYPES.includes(file.type) || file.size > MAX_BYTES) {
          failures.push(`${file.name}: usá JPEG, PNG, WebP o AVIF de hasta 6 MB.`);
        } else {
          const formData = new FormData();
          formData.set("image", file);
          const result = await uploadProductImageAction(productId, formData);
          if (result.error) failures.push(`${file.name}: ${result.error}`);
        }
        setProgress({ done: index + 1, total: files.length });
      }
      setErrors(failures);
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
    });
  }

  return (
    <div className="grid gap-2">
      <Field>
        <FieldLabel htmlFor={inputId}>Agregar fotografías</FieldLabel>
        <Input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={ACCEPTED_TYPES.join(",")}
          disabled={pending}
          className="py-2.5 file:mr-3 file:font-semibold"
          aria-describedby={`${inputId}-help`}
        />
        <FieldDescription id={`${inputId}-help`}>
          Hasta {MAX_FILES_PER_BATCH} por vez. JPEG, PNG, WebP o AVIF, hasta 6 MB cada una.
        </FieldDescription>
      </Field>
      <Button type="button" variant="outline" onClick={upload} disabled={pending}>
        <ImagePlus aria-hidden="true" />
        {progress ? `Subiendo ${Math.min(progress.done + 1, progress.total)} de ${progress.total}…` : "Subir fotografías"}
      </Button>
      <p className="sr-only" aria-live="polite">
        {progress ? `Subiendo ${progress.done} de ${progress.total}` : ""}
      </p>
      {errors.length ? (
        <ul role="alert" className="grid gap-1 rounded-panel bg-destructive/10 p-3 text-sm text-destructive">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export { ProductImageUploader };
