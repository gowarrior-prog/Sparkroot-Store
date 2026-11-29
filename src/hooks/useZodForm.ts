import type { ChangeEvent, FocusEvent, FormEvent } from "react";
import { useCallback, useState } from "react";
import type { z } from "zod";

export type FormErrors<T> = Partial<Record<keyof T, string>>;

interface UseZodFormOptions<T extends Record<string, unknown>> {
  schema: z.ZodType<T>;
  initialValues: T;
}

export function useZodForm<T extends Record<string, unknown>>({
  schema,
  initialValues,
}: UseZodFormOptions<T>) {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<FormErrors<T>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateAll = useCallback(
    (nextValues: T): { valid: boolean; data?: T; errors: FormErrors<T> } => {
      const parsed = schema.safeParse(nextValues);
      if (parsed.success) {
        return { valid: true, data: parsed.data, errors: {} };
      }
      const nextErrors: FormErrors<T> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof T | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      return { valid: false, errors: nextErrors };
    },
    [schema]
  );

  const setFieldValue = useCallback(
    <K extends keyof T>(name: K, value: T[K]) => {
      setValues((prev) => {
        const next = { ...prev, [name]: value };
        if (touched[name] || errors[name]) {
          const { errors: nextErrors } = validateAll(next);
          setErrors((prevErrors) => ({
            ...prevErrors,
            [name]: nextErrors[name],
          }));
        }
        return next;
      });
    },
    [errors, touched, validateAll]
  );

  const onChange = useCallback(
    (
      e: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >
    ) => {
      const target = e.target;
      const name = target.name as keyof T;
      if (!name) return;

      const value =
        target instanceof HTMLInputElement && target.type === "checkbox"
          ? target.checked
          : target instanceof HTMLInputElement && target.type === "number"
            ? target.value === ""
              ? ""
              : Number(target.value)
            : target.value;

      setFieldValue(name, value as T[keyof T]);
    },
    [setFieldValue]
  );

  const onBlur = useCallback(
    (
      e: FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
      const name = e.target.name as keyof T;
      if (!name) return;
      setTouched((prev) => ({ ...prev, [name]: true }));
      const { errors: nextErrors } = validateAll(values);
      setErrors((prev) => ({ ...prev, [name]: nextErrors[name] }));
    },
    [validateAll, values]
  );

  const handleSubmit = useCallback(
    (onValid: (data: T) => void | Promise<void>) =>
      async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const allTouched: Partial<Record<keyof T, boolean>> = {};
        for (const key of Object.keys(values) as Array<keyof T>) {
          allTouched[key] = true;
        }
        setTouched(allTouched);

        const result = validateAll(values);
        setErrors(result.errors);
        if (!result.valid || !result.data) return;

        setIsSubmitting(true);
        try {
          await onValid(result.data);
        } finally {
          setIsSubmitting(false);
        }
      },
    [validateAll, values]
  );

  const reset = useCallback(
    (nextValues?: T) => {
      setValues(nextValues ?? initialValues);
      setErrors({});
      setTouched({});
    },
    [initialValues]
  );

  return {
    values,
    errors,
    touched,
    isSubmitting,
    setValues,
    setFieldValue,
    onChange,
    onBlur,
    handleSubmit,
    reset,
  };
}
