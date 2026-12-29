"use client";

import { useCallback, useRef, useState } from "react";

type Contact = "thekedar" | "owner";
type PhoneField = "chowkidarPhone" | "thekedarPhone" | "ownerPhone";
type ErrorField = "address" | PhoneField | "contact";
type Errors = Partial<Record<ErrorField, string>>;

export type SiteDetails = Record<PhoneField, string> & {
  address: string;
  contact: Contact;
  photos: File[];
};

const PHONE_FIELDS: { name: PhoneField; label: string }[] = [
  { name: "chowkidarPhone", label: "Chowkidar phone number" },
  { name: "thekedarPhone", label: "Thekedar phone number" },
  { name: "ownerPhone", label: "Owner phone number" },
];

const CONTACTS: { value: Contact; label: string }[] = [
  { value: "thekedar", label: "Thekedar" },
  { value: "owner", label: "Owner" },
];

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-focus focus:ring-1 focus:ring-focus aria-invalid:border-red-600 dark:aria-invalid:border-red-400";

const menuButtonClass =
  "rounded-lg border border-line px-4 py-3.5 text-lg font-medium outline-none focus-visible:ring-2 focus-visible:ring-focus";

/** Strips spaces, dashes and a leading +91 or 0, leaving the 10-digit number. */
function normalizePhone(value: string) {
  return value.replace(/[\s()-]/g, "").replace(/^(?:\+91|91(?=\d{10}$)|0)/, "");
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-red-600 dark:text-red-400">
      {message}
    </p>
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

export function SiteForm({
  onSubmit,
}: {
  /** Receives the validated details. Connect this to storage to save them. */
  onSubmit?: (details: SiteDetails) => void | Promise<void>;
}) {
  const [contact, setContact] = useState<Contact | null>(null);
  const [photos, setPhotos] = useState<{ id: string; file: File }[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<{ ok: boolean; text: string }>();
  const [submitting, setSubmitting] = useState(false);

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

  function addPhotos(event: React.ChangeEvent<HTMLInputElement>) {
    const added = Array.from(event.target.files ?? [])
      .filter((file) => file.type.startsWith("image/"))
      .map((file, index) => ({
        id: `${Date.now()}-${index}-${file.name}`,
        file,
      }));
    setPhotos((current) => [...current, ...added]);
    // Lets the same photo be picked again after it is removed.
    event.target.value = "";
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const nextErrors: Errors = {};
    setStatus(undefined);

    const address = String(data.get("address") ?? "").trim();
    if (!address) nextErrors.address = "Enter the site address.";

    const phones = {} as Record<PhoneField, string>;
    for (const { name } of PHONE_FIELDS) {
      phones[name] = normalizePhone(String(data.get(name) ?? ""));
      if (phones[name] && !/^[6-9]\d{9}$/.test(phones[name])) {
        nextErrors[name] = "Enter a valid 10-digit mobile number.";
      }
    }

    if (!contact) {
      nextErrors.contact = "Select thekedar or owner.";
    } else if (!phones[`${contact}Phone`]) {
      nextErrors[`${contact}Phone`] =
        `Enter the ${contact}'s number, since they are the main contact.`;
    }

    setErrors(nextErrors);
    const firstError = (
      ["address", ...PHONE_FIELDS.map(({ name }) => name), "contact"] as const
    ).find((name) => nextErrors[name]);
    if (firstError || !contact) {
      form.querySelector<HTMLElement>(`[name="${firstError}"]`)?.focus();
      return;
    }

    if (!onSubmit) {
      setStatus({
        ok: false,
        text: "The details are valid, but saving isn't set up yet. Nothing was stored.",
      });
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        address,
        ...phones,
        contact,
        photos: photos.map(({ file }) => file),
      });
      form.reset();
      setContact(null);
      setPhotos([]);
      setStatus({ ok: true, text: "Site details saved." });
    } catch {
      setStatus({
        ok: false,
        text: "Couldn't save the site details. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="address" className="font-medium">
          Address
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

      {PHONE_FIELDS.map(({ name, label }) => (
        <div key={name} className="flex flex-col gap-1.5">
          <label htmlFor={name} className="font-medium">
            {label}
          </label>
          <input
            id={name}
            name={name}
            type="tel"
            inputMode="tel"
            autoComplete="off"
            aria-invalid={Boolean(errors[name])}
            aria-describedby={errors[name] ? `${name}-error` : undefined}
            className={inputClass}
          />
          <FieldError id={`${name}-error`} message={errors[name]} />
        </div>
      ))}

      <fieldset
        aria-describedby={errors.contact ? "contact-error" : undefined}
        className="flex flex-col gap-1.5"
      >
        <legend className="mb-1.5 font-medium">Main contact</legend>
        <div className="flex gap-6">
          {CONTACTS.map(({ value, label }) => (
            <label key={value} className="flex items-center gap-2 py-2">
              <input
                type="checkbox"
                name="contact"
                value={value}
                checked={contact === value}
                onChange={(event) =>
                  setContact(event.target.checked ? value : null)
                }
                className="size-5 accent-primary"
              />
              {label}
            </label>
          ))}
        </div>
        <FieldError id="contact-error" message={errors.contact} />
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <span className="font-medium">Site photos</span>
        <button
          type="button"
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
        disabled={submitting}
        className="rounded-lg bg-primary px-5 py-3 font-medium text-white outline-none hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50"
      >
        {submitting ? "Saving…" : "Save site"}
      </button>

      <p
        role="status"
        className={
          status?.ok
            ? "text-green-700 dark:text-green-400"
            : "text-amber-700 dark:text-amber-400"
        }
      >
        {status?.text}
      </p>
    </form>
  );
}
