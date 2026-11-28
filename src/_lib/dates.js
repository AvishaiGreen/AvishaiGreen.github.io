const fmt = (d, month) =>
  new Date(d).toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month, day: "numeric" });

export const readableDate = (d) => fmt(d, "long");
export const shortDate = (d) => fmt(d, "short");
