import { GeneralUpload } from "@aviala-design/icons";
import {
  FileInput,
  FileInputDropzone,
  createFileInputController,
  type FileInputDropzoneState,
  type FileInputValueChangeDetails,
} from "@ui-sdk/react/file-input";
import { cva, type VariantProps } from "class-variance-authority";
import {
  forwardRef,
  useMemo,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "../lib/utils";
import { useLocaleMessages } from "../locale";
import { Typeface } from "./typeface";
import { Typography } from "./typography";

/** Figma Components → Information Collect → Upload (527:56239) */
export type UploadStyle = "default" | "large";

const uploadVariants = cva("aviala-upload aviala-focus-ring", {
  variants: {
    style: {
      default: "aviala-upload--style-default",
      large: "aviala-upload--style-large",
    },
  },
  defaultVariants: {
    style: "default",
  },
});

export type UploadProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "onChange" | "style"
> &
  VariantProps<typeof uploadVariants> & {
    /** Primary line — Large style */
    title?: ReactNode;
    /** Secondary line — Large style */
    description?: ReactNode;
    /** Default style button label */
    label?: ReactNode;
    accept?: string;
    multiple?: boolean;
    disabled?: boolean;
    /** Enable drag-and-drop (Large style defaults to true) */
    dragAndDrop?: boolean;
    onChange?: (files: FileList | null) => void;
    inputProps?: Omit<
      InputHTMLAttributes<HTMLInputElement>,
      "type" | "accept" | "multiple" | "disabled" | "onChange"
    >;
  };

function toFileList(files: readonly File[]): FileList | null {
  if (files.length === 0) return null;
  try {
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    return transfer.files;
  } catch {
    return files as unknown as FileList;
  }
}

export const Upload = forwardRef<HTMLDivElement, UploadProps>(
  (
    {
      className,
      style = "default",
      title,
      description,
      label,
      accept,
      multiple,
      disabled,
      dragAndDrop,
      onChange,
      inputProps,
      onDragOver,
      onDragLeave,
      onDrop,
      ...props
    },
    ref
  ) => {
    const locale = useLocaleMessages("Upload");
    const resolvedTitle = title ?? locale.title;
    const resolvedDescription = description ?? locale.description;
    const resolvedLabel = label ?? locale.label;
    const resolvedStyle = style ?? "default";
    const allowDrag = dragAndDrop ?? resolvedStyle === "large";
    const controller = useMemo(() => createFileInputController(), []);

    const openPicker = () => {
      if (disabled) return;
      controller.open();
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openPicker();
      }
    };

    const content = (
      <>
        <span className="aviala-upload__icon" aria-hidden>
          <GeneralUpload
            width={
              resolvedStyle === "default"
                ? "var(--button-regular-icon-size, var(--button-size-regular-icon-width))"
                : 16
            }
            height={
              resolvedStyle === "default"
                ? "var(--button-regular-icon-size, var(--button-size-regular-icon-width))"
                : 16
            }
          />
        </span>
        {resolvedStyle === "large" ? (
          <Typeface
            className="aviala-upload__typeface"
            content="textCaption"
            primary={resolvedTitle}
            secondary={resolvedDescription}
          />
        ) : (
          <Typography level="text" as="span" className="aviala-upload__label">
            {resolvedLabel}
          </Typography>
        )}
      </>
    );

    return (
      <FileInput
        controller={controller}
        accept={accept}
        multiple={multiple}
        capture={inputProps?.capture}
        required={inputProps?.required}
        disabled={disabled}
        name={inputProps?.name}
        form={inputProps?.form}
        onValueChange={(
          _files: File[],
          details: FileInputValueChangeDetails
        ) => {
          onChange?.(toFileList(details.added));
        }}
        className="aviala-upload-layout"
        data-style={resolvedStyle}
      >
        {allowDrag ? (
          <FileInputDropzone
            ref={ref}
            role="button"
            tabIndex={disabled ? -1 : 0}
            className={cn(uploadVariants({ style: resolvedStyle }), className)}
            data-style={resolvedStyle}
            data-disabled={disabled ? "true" : undefined}
            aria-disabled={disabled || undefined}
            onClick={openPicker}
            onKeyDown={handleKeyDown}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            {...props}
            render={(
              elementProps: Record<string, any>,
              state: FileInputDropzoneState
            ) => (
              <div
                {...elementProps}
                data-style={resolvedStyle}
                data-disabled={state.disabled ? "true" : undefined}
                data-dragging={state.dragging ? "true" : undefined}
              >
                {content}
              </div>
            )}
          />
        ) : (
          <div
            ref={ref}
            role="button"
            tabIndex={disabled ? -1 : 0}
            className={cn(uploadVariants({ style: resolvedStyle }), className)}
            data-style={resolvedStyle}
            data-disabled={disabled ? "true" : undefined}
            aria-disabled={disabled || undefined}
            onClick={openPicker}
            onKeyDown={handleKeyDown}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            {...props}
          >
            {content}
          </div>
        )}
      </FileInput>
    );
  }
);
Upload.displayName = "Upload";