// What visitors and customers may see about a service.
// Deliberately leaves out internal fields (timestamps, anything added later).
export const toPublicService = (service) => ({
  id: String(service._id),
  slug: service.slug || "",
  name: service.name,
  objective: service.objective || "",
  description: service.description,
  category: service.category,
  price: service.price, // starting price
  duration: service.duration || "",
  icon: service.icon || "",
  active: service.active,
});
