export type Contact = "thekedar" | "owner";
export type WorkType = "With material" | "Thekedar labour rate";
type Person = "chowkidar" | Contact;
type NameField = `${Person}Name`;
type PhoneField = `${Person}Phone`;
export type SiteField =
  | "address"
  | NameField
  | PhoneField
  | "people"
  | "contact"
  | "workType"
  | "photos";
export type SiteErrors = Partial<Record<SiteField, string>>;
export type SiteDetails = Record<NameField | PhoneField, string> & {
  address: string;
  contact: Contact | "";
  /** Empty unless the main contact is the thekedar. */
  workType: WorkType | "";
};

export const PEOPLE: { id: Person; label: string }[] = [
  { id: "chowkidar", label: "Chowkidar" },
  { id: "thekedar", label: "Thekedar" },
  { id: "owner", label: "Owner" },
];

/** Strips spaces, dashes and a leading +91 or 0, leaving the 10-digit number. */
function normalizePhone(value: string) {
  return value.replace(/[\s()-]/g, "").replace(/^(?:\+91|91(?=\d{10}$)|0)/, "");
}

/** Validates form values. Used by both the form and the API. */
export function parseSiteDetails(
  input: Record<string, unknown>,
): { details: SiteDetails; errors?: never } | { errors: SiteErrors } {
  const text = (name: string) =>
    typeof input[name] === "string" ? input[name].trim() : "";
  const errors: SiteErrors = {};

  const address = text("address");
  if (!address) errors.address = "Enter the site address.";
  else if (address.length > 1000) errors.address = "Use a shorter address.";

  const people = {} as Record<NameField | PhoneField, string>;
  for (const { id } of PEOPLE) {
    const name = text(`${id}Name`);
    if (name.length > 100) errors[`${id}Name`] = "Use a shorter name.";
    people[`${id}Name`] = name;

    const phone = normalizePhone(text(`${id}Phone`));
    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
      errors[`${id}Phone`] = "Enter a valid 10-digit mobile number.";
    }
    people[`${id}Phone`] = phone;
  }

  if (!PEOPLE.some(({ id }) => people[`${id}Name`] && people[`${id}Phone`])) {
    errors.people =
      "Enter both the name and phone number of the chowkidar, thekedar or owner.";
  }

  const contact =
    input.contact === "thekedar" || input.contact === "owner"
      ? input.contact
      : "";

  let workType: WorkType | "" = "";
  if (contact === "thekedar") {
    if (
      input.workType === "With material" ||
      input.workType === "Thekedar labour rate"
    ) {
      workType = input.workType;
    } else {
      errors.workType = "Select with material or thekedar labour rate.";
    }
  }

  return Object.keys(errors).length > 0
    ? { errors }
    : { details: { address, ...people, contact, workType } };
}
