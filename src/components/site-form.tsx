"use client";

import { useCallback, useRef, useState } from "react";
import { Toast, type ToastMessage } from "@/components/toast";
import { saveSite } from "@/lib/save-site";
import {
  PEOPLE,
  parseSiteDetails,
  type Contact,
  type SiteErrors,
  type SiteField,
  type WorkType,
} from "@/lib/site-details";

const CONTACTS: { value: Contact; label: string }[] = [
  { value: "thekedar", label: "Thekedar" },
  { value: "owner", label: "Owner" },
];

const WORK_TYPES: { value: WorkType; label: string }[] = [
  { value: "With material", label: "With material" },
  { value: "Thekedar labour rate", label: "Thekedar labour rate" },
];

/** Order on screen, used to focus the first field with an error. */
const FIELD_ORDER: SiteField[] = [
  "address",
  ...PEOPLE.flatMap(({ id }) => [`${id}Name`, `${id}Phone`] as const),
  "people",
  "contact",
  "workType",
  "photos",
];

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-focus focus:ring-1 focus:ring-focus aria-invalid:border-red-600 dark:aria-invalid:border-red-400";

const menuButtonClass =
  "rounded-lg border border-line px-4 py-3.5 text-lg font-medium outline-none focus-visible:ring-2 focus-visible:ring-focus";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-red-600 dark:text-red-400">
      {message}
    </p>
  );
}

function TextField({
  name,
  label,
  type = "text",
  error,
}: {
  name: SiteField;
  label: string;
  type?: "text" | "tel";
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        className={inputClass}
      />
      <FieldError id={`${name}-error`} message={error} />
    </div>
  );
}

/** Checkboxes where ticking one unticks the other. */
function CheckboxChoice<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  error,
}: {
  name: SiteField;
  legend: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
  error?: string;
}) {
  return (
    <fieldset
      aria-describedby={error ? `${name}-error` : undefined}
      className="flex flex-col gap-1.5"
    >
      <legend className="mb-1.5 font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-x-6">
        {options.map((option) => (
          <label key={option.value} className="flex items-center gap-2 py-2">
            <input
              type="checkbox"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={(event) =>
                onChange(event.target.checked ? option.value : null)
              }
              className="size-5 accent-primary"
            />
            {option.label}
          </label>
        ))}
      </div>
      <FieldError id={`${name}-error`} message={error} />
    </fieldset>
  );
}

function PhotoPreview({
  file,
  onRemove,
}: {
  file: File;
  onRemove: () => void;
}) {
  const showFile = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img) return;
      const url = URL.createObjectURL(file);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );

  return (
    <li className="relative aspect-square overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
      {/* eslint-disable-next-line @next/next/no-img-element -- local file preview */}
      <img ref={showFile} alt={file.name} className="size-full object-cover" />
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${file.name}`}
        className="absolute right-1 top-1 flex size-8 items-center justify-center rounded-full bg-black/70 text-lg leading-none text-white hover:bg-black"
      >
        ×
      </button>
    </li>
  );
}

export function SiteForm() {
  const [contact, setContact] = useState<Contact | null>(null);
  const [workType, setWorkType] = useState<WorkType | null>(null);
  const [photos, setPhotos] = useState<{ id: string; file: File }[]>([]);
  const [errors, setErrors] = useState<SiteErrors>({});
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [progress, setProgress] = useState<string>();

  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDialogElement>(null);

  function choosePhotos() {
    // Phones and tablets get the camera/gallery menu; computers the file picker.
    if (window.matchMedia("(pointer: coarse)").matches) {
      menuRef.current?.showModal();
    } else {
      galleryRef.current?.click();
    }
  }

  function openPicker(input: HTMLInputElement | null) {
    input?.click();
    menuRef.current?.close();
  }

  function clearErrors(...names: string[]) {
    setErrors((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([name]) => !names.includes(name)),
      ),
    );
  }

  /** Clears a field's error as soon as it is edited. */
  function handleChange(event: React.ChangeEvent<HTMLFormElement>) {
    const name: string = event.target.name;
    if (!name) return;
    clearErrors(name, ...(/(Name|Phone)$/.test(name) ? ["people"] : []));
  }

  function addPhotos(event: React.ChangeEvent<HTMLInputElement>) {
    const added = Array.from(event.target.files ?? [])
      .filter((file) => file.type.startsWith("image/"))
      .map((file, index) => ({
        id: `${Date.now()}-${index}-${file.name}`,
        file,
      }));
    setPhotos((current) => [...current, ...added]);
    if (added.length > 0) clearErrors("photos");
    // Lets the same photo be picked again after it is removed.
    event.target.value = "";
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setToast(null);

    const parsed = parseSiteDetails({
      ...Object.fromEntries(new FormData(form)),
      contact,
      workType,
    });
    const errors: SiteErrors = { ...parsed.errors };
    if (photos.length === 0) errors.photos = "Add at least one site photo.";
    setErrors(errors);
    if (parsed.errors || errors.photos) {
      const firstError = FIELD_ORDER.find((name) => errors[name]);
      const target = firstError === "people" ? "chowkidarName" : firstError;
      form.querySelector<HTMLElement>(`[name="${target}"]`)?.focus();
      return;
    }

    setProgress("Saving…");
    try {
      await saveSite(
        parsed.details,
        photos.map(({ file }) => file),
        setProgress,
        (count) =>
          setToast({
            type: "success",
            text: count === 1 ? "Photo uploaded." : `${count} photos uploaded.`,
          }),
      );
      form.reset();
      setContact(null);
      setWorkType(null);
      setPhotos([]);
      setToast({ type: "success", text: "Site details saved." });
    } catch (error) {
      setToast({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Couldn't save the site details. Please try again.",
      });
    } finally {
      setProgress(undefined);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      onChange={handleChange}
      noValidate
      className="flex flex-col gap-6"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="address" className="font-medium">
          Address *
        </label>
        <textarea
          id="address"
          name="address"
          rows={3}
          required
          aria-invalid={Boolean(errors.address)}
          aria-describedby={errors.address ? "address-error" : undefined}
          className={inputClass}
        />
        <FieldError id="address-error" message={errors.address} />
      </div>

      <div className="flex flex-col gap-1.5">
        <p>
          Name and phone number are required for at least one person: chowkidar,
          thekedar or owner.
        </p>
        <FieldError id="people-error" message={errors.people} />
      </div>

      {PEOPLE.map(({ id, label }) => (
        <div
          key={id}
          role="group"
          aria-labelledby={`${id}-heading`}
          className="overflow-hidden rounded-xl border border-line bg-surface"
        >
          <h2
            id={`${id}-heading`}
            className="border-b border-line border-l-4 border-l-primary px-4 py-2.5 text-lg font-semibold"
          >
            {label}
          </h2>
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            <TextField
              name={`${id}Name`}
              label="Name"
              error={errors[`${id}Name`]}
            />
            <TextField
              name={`${id}Phone`}
              label="Phone number"
              type="tel"
              error={errors[`${id}Phone`]}
            />
          </div>
        </div>
      ))}

      <CheckboxChoice
        name="contact"
        legend="Main contact (optional)"
        options={CONTACTS}
        value={contact}
        onChange={(value) => {
          setContact(value);
          setWorkType(null);
        }}
        error={errors.contact}
      />

      {contact === "thekedar" && (
        <CheckboxChoice
          name="workType"
          legend="Thekedar work type"
          options={WORK_TYPES}
          value={workType}
          onChange={setWorkType}
          error={errors.workType}
        />
      )}

      <div className="flex flex-col gap-1.5">
        <span className="font-medium">Site photos *</span>
        <button
          type="button"
          name="photos"
          aria-describedby={errors.photos ? "photos-error" : undefined}
          onClick={choosePhotos}
          className="rounded-lg border border-dashed border-line bg-surface px-4 py-3 outline-none hover:border-focus focus-visible:ring-2 focus-visible:ring-focus"
        >
          {photos.length > 0
            ? `Add more photos (${photos.length} added)`
            : "Add site photos"}
        </button>
        <input
          ref={galleryRef}
          id="photos"
          type="file"
          accept="image/*"
          multiple
          onChange={addPhotos}
          aria-label="Choose site photos"
          className="hidden"
        />
        <input
          ref={cameraRef}
          id="camera"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={addPhotos}
          aria-label="Take a site photo"
          className="hidden"
        />
        <dialog
          ref={menuRef}
          aria-label="Add site photos"
          onClick={(event) => {
            // A click on the dialog itself, not its content, is the backdrop.
            if (event.target === event.currentTarget) event.currentTarget.close();
          }}
          className="mx-auto mb-0 mt-auto w-full max-w-xl rounded-t-2xl bg-surface text-foreground backdrop:bg-black/50"
        >
          <div className="flex flex-col gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() => openPicker(cameraRef.current)}
              className={menuButtonClass}
            >
              Camera
            </button>
            <button
              type="button"
              onClick={() => openPicker(galleryRef.current)}
              className={menuButtonClass}
            >
              Gallery
            </button>
            <button
              type="button"
              onClick={() => menuRef.current?.close()}
              className="rounded-lg px-4 py-3"
            >
              Cancel
            </button>
          </div>
        </dialog>
        <FieldError id="photos-error" message={errors.photos} />
        {photos.length > 0 && (
          <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {photos.map(({ id, file }) => (
              <PhotoPreview
                key={id}
                file={file}
                onRemove={() =>
                  setPhotos((current) =>
                    current.filter((photo) => photo.id !== id),
                  )
                }
              />
            ))}
          </ul>
        )}
      </div>

      <button
        type="submit"
        disabled={Boolean(progress)}
        className="rounded-lg bg-primary px-5 py-3 font-medium text-white outline-none hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50"
      >
        {progress ?? "Save site"}
      </button>

      <Toast message={toast} onClose={setToast} />
    </form>
  );
}
