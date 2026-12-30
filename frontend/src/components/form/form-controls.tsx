"use client";

import {
  forwardRef,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

type FieldBaseProps = {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  id?: string;
};

function FieldFrame({
  label,
  hint,
  error,
  required,
  id,
  children,
}: FieldBaseProps & { children: ReactNode }) {
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-foreground">
          {label}
          {required && <span className="ml-1 text-destructive">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="text-[11px] font-medium text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

const controlClass =
  "flex min-h-10 w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground/75 hover:border-primary/40 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15";

export type TextInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & FieldBaseProps;

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { label, hint, error, required, className, id, ...props },
  ref,
) {
  return (
    <FieldFrame label={label} hint={hint} error={error} required={required} id={id}>
      <input ref={ref} id={id} required={required} aria-invalid={Boolean(error)} className={cn(controlClass, className)} {...props} />
    </FieldFrame>
  );
});

export type NumberInputProps = Omit<TextInputProps, "type">;

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput(props, ref) {
  return <TextInput ref={ref} type="number" inputMode="decimal" {...props} />;
});

export type DatePickerProps = Omit<TextInputProps, "type">;

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(function DatePicker(props, ref) {
  return <TextInput ref={ref} type="date" {...props} />;
});

export type TimePickerProps = Omit<TextInputProps, "type">;

export const TimePicker = forwardRef<HTMLInputElement, TimePickerProps>(function TimePicker(props, ref) {
  return <TextInput ref={ref} type="time" {...props} />;
});

export type DateTimePickerProps = Omit<TextInputProps, "type">;

export const DateTimePicker = forwardRef<HTMLInputElement, DateTimePickerProps>(function DateTimePicker(props, ref) {
  return <TextInput ref={ref} type="datetime-local" {...props} />;
});

export type TextAreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "size"> & FieldBaseProps;

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { label, hint, error, required, className, id, ...props },
  ref,
) {
  return (
    <FieldFrame label={label} hint={hint} error={error} required={required} id={id}>
      <textarea ref={ref} id={id} required={required} aria-invalid={Boolean(error)} className={cn(controlClass, "min-h-28 resize-y", className)} {...props} />
    </FieldFrame>
  );
});

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectInputProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> &
  FieldBaseProps & { options: SelectOption[]; placeholder?: string };

export const SelectInput = forwardRef<HTMLSelectElement, SelectInputProps>(function SelectInput(
  { label, hint, error, required, className, id, options, placeholder, ...props },
  ref,
) {
  return (
    <FieldFrame label={label} hint={hint} error={error} required={required} id={id}>
      <select ref={ref} id={id} required={required} aria-invalid={Boolean(error)} className={cn(controlClass, "cursor-pointer", className)} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
        ))}
      </select>
    </FieldFrame>
  );
});

export type MultiSelectInputProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "size" | "multiple" | "onChange"> &
  FieldBaseProps & { options: SelectOption[]; selectedValues: string[]; onValuesChange: (values: string[]) => void };

export const MultiSelectInput = forwardRef<HTMLSelectElement, MultiSelectInputProps>(function MultiSelectInput(
  { label, hint, error, required, className, id, options, selectedValues, onValuesChange, ...props },
  ref,
) {
  return (
    <FieldFrame label={label} hint={hint || "Use Ctrl or Command to select multiple options."} error={error} required={required} id={id}>
      <select
        ref={ref}
        id={id}
        multiple
        required={required}
        aria-invalid={Boolean(error)}
        value={selectedValues}
        onChange={(event) => onValuesChange(Array.from(event.currentTarget.selectedOptions, (option) => option.value))}
        className={cn(controlClass, "min-h-28 cursor-pointer py-2", className)}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
        ))}
      </select>
    </FieldFrame>
  );
});

export type RangeInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> & FieldBaseProps;

export const RangeInput = forwardRef<HTMLInputElement, RangeInputProps>(function RangeInput(
  { label, hint, error, required, className, id, ...props },
  ref,
) {
  return (
    <FieldFrame label={label} hint={hint} error={error} required={required} id={id}>
      <input ref={ref} id={id} type="range" required={required} aria-invalid={Boolean(error)} className={cn("w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50", className)} {...props} />
    </FieldFrame>
  );
});

export type CheckboxInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> & FieldBaseProps;

export const CheckboxInput = forwardRef<HTMLInputElement, CheckboxInputProps>(function CheckboxInput(
  { label, hint, error, required, className, id, ...props },
  ref,
) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5 text-xs font-medium text-foreground">
        <input ref={ref} id={id} type="checkbox" required={required} aria-invalid={Boolean(error)} className="mt-0.5 size-4 shrink-0 accent-primary" {...props} />
        <span>{label}{required && <span className="ml-1 text-destructive">*</span>}</span>
      </label>
      {error ? <p role="alert" className="text-[11px] text-destructive">{error}</p> : hint ? <p className="pl-6 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
});

export type RadioOption = { value: string; label: string; disabled?: boolean };

export type RadioGroupInputProps = FieldBaseProps & {
  name: string;
  value: string;
  options: RadioOption[];
  onValueChange: (value: string) => void;
  direction?: "horizontal" | "vertical";
  disabled?: boolean;
};

export function RadioGroupInput({
  label,
  hint,
  error,
  required,
  className,
  id,
  name,
  value,
  options,
  onValueChange,
  direction = "vertical",
  disabled,
}: RadioGroupInputProps) {
  return (
    <FieldFrame label={label} hint={hint} error={error} required={required} id={id}>
      <div className={cn("flex gap-3", direction === "vertical" ? "flex-col" : "flex-row flex-wrap", className)}>
        {options.map((option) => (
          <label key={option.value} className={cn("inline-flex items-center gap-2 text-xs font-medium text-foreground", (disabled || option.disabled) && "cursor-not-allowed opacity-50")}>
            <input type="radio" name={name} value={option.value} checked={value === option.value} disabled={disabled || option.disabled} required={required} onChange={() => onValueChange(option.value)} className="size-4 accent-primary" />
            {option.label}
          </label>
        ))}
      </div>
    </FieldFrame>
  );
}

export type ToggleInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> & FieldBaseProps;

export const ToggleInput = forwardRef<HTMLInputElement, ToggleInputProps>(function ToggleInput(
  { label, hint, error, required, className, id, ...props },
  ref,
) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-3 text-xs font-medium text-foreground">
        <span>{label}{required && <span className="ml-1 text-destructive">*</span>}</span>
        <input ref={ref} id={id} type="checkbox" role="switch" required={required} aria-invalid={Boolean(error)} className="relative h-5 w-9 cursor-pointer appearance-none rounded-full bg-muted transition-colors checked:bg-primary after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:shadow after:transition-transform checked:after:translate-x-4" {...props} />
      </label>
      {error ? <p role="alert" className="text-[11px] text-destructive">{error}</p> : hint ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
});

export type SearchInputProps = Omit<TextInputProps, "type">;

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(props, ref) {
  return <TextInput ref={ref} type="search" {...props} />;
});

export type FileInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> & FieldBaseProps;

export const FileInput = forwardRef<HTMLInputElement, FileInputProps>(function FileInput(
  { label, hint, error, required, className, id, ...props },
  ref,
) {
  return (
    <FieldFrame label={label} hint={hint} error={error} required={required} id={id}>
      <input ref={ref} id={id} type="file" required={required} aria-invalid={Boolean(error)} className={cn(controlClass, "file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-primary", className)} {...props} />
    </FieldFrame>
  );
});
