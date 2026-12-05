const dateTimeFormatter = new Intl.DateTimeFormat("es-UY", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Montevideo",
});

export function formatAdminDateTime(value: string) {
  return dateTimeFormatter.format(new Date(value));
}
