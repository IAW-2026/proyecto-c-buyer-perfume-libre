"use client";

import React from "react";
import { Controller, Control, FieldPath, FieldValues } from "react-hook-form";
import { Field, FieldError, FieldLabel } from "../../ui/field";
import { Input } from "../../ui/input";
import { cn } from "@/lib/utils";

type Props<T extends FieldValues> = {
  nombre: FieldPath<T>;
  control: Control<T>;
  texto: React.ReactNode;
  ejemplo?: string;
  className?: string;
  inputProps?: React.ComponentProps<typeof Input>;
};

export default function CampoFormulario<T extends FieldValues = FieldValues>({
  nombre,
  control,
  texto,
  ejemplo,
  className,
  inputProps,
}: Props<T>) {
  return (
    <Controller
      name={nombre}
      control={control}
      render={({ field, fieldState }) => (
        <Field
          data-invalid={fieldState.invalid}
          className={cn("gap-1.5", className)}
        >
          <FieldLabel className="text-[11px] uppercase tracking-widest font-semibold text-muted-foreground">
            {texto}
          </FieldLabel>
          <Input
            {...field}
            aria-invalid={fieldState.invalid}
            placeholder={ejemplo}
            {...inputProps}
            className={cn(
              "h-10 rounded-sm bg-secondary/20 border-border/60 text-[13px] placeholder:text-muted-foreground/50 focus-visible:border-accent focus-visible:ring-accent/25",
              inputProps?.className,
            )}
          />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}
