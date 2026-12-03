// "UI/UX Design" -> "ui-ux-design"  (used for public service page addresses)
export const slugify = (text) =>
  String(text)
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

// Makes sure the slug is not already used by another service
export async function uniqueSlug(Model, name, ignoreId) {
  const base = slugify(name) || "service";
  let slug = base;
  let counter = 2;

  while (await Model.exists({ slug, ...(ignoreId ? { _id: { $ne: ignoreId } } : {}) })) {
    slug = `${base}-${counter}`;
    counter += 1;
  }
  return slug;
}
