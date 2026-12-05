import {
  FilesNormalFile,
  GeneralDelete,
  GeneralRefresh,
  GeneralUpload,
  SymbolEye,
} from "@aviala-design/icons";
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
  type MouseEvent,
  type ReactNode,
} from "react";
import { cn } from "../lib/utils";
import { useLocaleMessages } from "../locale";
import { Button } from "./button";
import { Progress } from "./progress";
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

/** Figma Components → Information Collect → UploadList */
export type UploadListVariant = "default" | "grouped";
export type UploadListItemStatus = "uploading" | "success" | "error";

export type UploadListProps = HTMLAttributes<HTMLDivElement> & {
  /** Figma `Type` — plain list vs grouped card surface */
  variant?: UploadListVariant;
};

export const UploadList = forwardRef<HTMLDivElement, UploadListProps>(
  ({ className, variant = "default", children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("aviala-upload-list", className)}
      data-variant={variant ?? "default"}
      {...props}
    >
      {children}
    </div>
  )
);
UploadList.displayName = "UploadList";

export type UploadListItemProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> & {
  /** Figma `State` — uploading shows the progress bar */
  status?: UploadListItemStatus;
  /** Primary line — file name */
  fileName: ReactNode;
  /** Secondary line — size / meta text */
  description?: ReactNode;
  /** Alias for `description`; `description` wins when both are passed. */
  meta?: ReactNode;
  /** 0–100, rendered while `status="uploading"` */
  progress?: number;
  /** Custom trailing action group — replaces the callback-driven buttons */
  actions?: ReactNode;
  onRetry?: (event: MouseEvent<HTMLButtonElement>) => void;
  onRemove?: (event: MouseEvent<HTMLButtonElement>) => void;
  onPreview?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Leading file icon override — defaults to the catalog file icon */
  icon?: ReactNode;
};

export const UploadListItem = forwardRef<HTMLDivElement, UploadListItemProps>(
  (
    {
      className,
      status = "success",
      fileName,
      description,
      meta,
      progress,
      actions,
      onRetry,
      onRemove,
      onPreview,
      icon,
      ...props
    },
    ref
  ) => {
    const locale = useLocaleMessages("Upload");
    const resolvedStatus = status ?? "success";
    const resolvedDescription = description ?? meta;
    const iconSize =
      "var(--upload-list-item-icon-size, var(--size-semilarge, 1.375rem))";

    const defaultActions = (
      <>
        {resolvedStatus === "error" && onRetry ? (
          <Button
            mode="noBackgroundCustom"
            size="regular"
            iconOnly
            aria-label={locale.retry ?? "Retry"}
            leftIcon={<GeneralRefresh aria-hidden />}
            onClick={onRetry}
          />
        ) : null}
        {resolvedStatus === "success" && onPreview ? (
          <Button
            mode="noBackgroundCustom"
            size="regular"
            iconOnly
            aria-label={locale.preview ?? "Preview"}
            leftIcon={<SymbolEye aria-hidden />}
            onClick={onPreview}
          />
        ) : null}
        {onRemove ? (
          <Button
            mode="noBackgroundCustom"
            size="regular"
            iconOnly
            aria-label={locale.remove ?? "Remove"}
            leftIcon={<GeneralDelete aria-hidden />}
            onClick={onRemove}
          />
        ) : null}
      </>
    );
    const hasDefaultActions = Boolean(
      (resolvedStatus === "error" && onRetry) ||
        (resolvedStatus === "success" && onPreview) ||
        onRemove
    );
    const trailing =
      actions !== undefined
        ? actions
        : hasDefaultActions
          ? defaultActions
          : null;

    return (
      <div
        ref={ref}
        className={cn("aviala-upload-list-item", className)}
        data-status={resolvedStatus}
        {...props}
      >
        <span className="aviala-upload-list-item__icon" aria-hidden>
          {icon ?? <FilesNormalFile width={iconSize} height={iconSize} />}
        </span>
        <div className="aviala-upload-list-item__body">
          <div className="aviala-upload-list-item__content">
            <div className="aviala-upload-list-item__head">
              <Typography
                level="text"
                as="span"
                className="aviala-upload-list-item__title"
              >
                {fileName}
              </Typography>
              {resolvedDescription != null ? (
                <Typography
                  level="caption"
                  as="span"
                  className="aviala-upload-list-item__description"
                >
                  {resolvedDescription}
                </Typography>
              ) : null}
            </div>
            {trailing != null ? (
              <div className="aviala-upload-list-item__actions">
                {trailing}
              </div>
            ) : null}
          </div>
          {resolvedStatus === "uploading" ? (
            <Progress
              className="aviala-upload-list-item__progress"
              value={progress ?? 0}
              shape="bar"
              showLabel={false}
            />
          ) : null}
        </div>
      </div>
    );
  }
);
UploadListItem.displayName = "UploadListItem";