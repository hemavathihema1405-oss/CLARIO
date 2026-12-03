import { Router } from "express";
import { z } from "zod";
import { Service } from "../models/Service.js";
import { Request } from "../models/Request.js";
import { Feedback } from "../models/Feedback.js";
import { optionalAuth, protect, restrictTo, isAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { toPublicService } from "../utils/publicService.js";
import { uniqueSlug } from "../utils/slug.js";

const router = Router();

const idParam = z.object({ id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id.") });
const slugParam = z.object({ slug: z.string().regex(/^[a-z0-9-]{1,60}$/, "Invalid service.") });

// Must match the icons the pages can draw (see front/src/utils/serviceIcons.jsx)
export const SERVICE_ICONS = [
  "globe", "palette", "smartphone", "megaphone", "search", "code", "wrench", "chart", "shield", "cloud",
];

const serviceSchema = z.object({
  name: z.string().trim().min(2, "Service name is required.").max(80),
  description: z.string().trim().min(2, "Description is required.").max(500),
  category: z.string().trim().min(2, "Category is required.").max(50),
  price: z.coerce
    .number({ invalid_type_error: "Please enter a valid price." })
    .min(0, "Please enter a valid price.")
    .max(100000000),
  objective: z.string().trim().max(300, "The objective is too long (maximum 300 characters).").optional(),
  duration: z.string().trim().max(40, "The duration is too long (maximum 40 characters).").optional(),
  icon: z.enum(SERVICE_ICONS, { errorMap: () => ({ message: "Please choose an icon from the list." }) })
    .or(z.literal(""))
    .optional(),
  active: z.boolean().optional(),
});

// ---------- PUBLIC: no login needed ----------

// GET /api/services  -> Explore Services page, request form dropdown.
// Visitors and customers see active services (public details only); admins see everything.
router.get(
  "/",
  optionalAuth,
  asyncHandler(async (req, res) => {
    if (isAdmin(req.user)) {
      const services = await Service.find().sort({ createdAt: 1 });
      return res.json({ success: true, services });
    }

    const services = await Service.find({ active: true }).sort({ createdAt: 1 });
    res.json({ success: true, services: services.map(toPublicService) });
  })
);

// GET /api/services/slug/web-development  -> one service details page
router.get(
  "/slug/:slug",
  validate({ params: slugParam }),
  asyncHandler(async (req, res) => {
    const service = await Service.findOne({ slug: req.params.slug, active: true });
    if (!service) throw new ApiError(404, "This service is not available.");
    res.json({ success: true, service: toPublicService(service) });
  })
);

// ---------- Service Management page (admin only) ----------
router.use(protect, restrictTo("admin"));

// POST /api/services
router.post(
  "/",
  validate({ body: serviceSchema }),
  asyncHandler(async (req, res) => {
    if (await Service.exists({ name: req.body.name })) {
      throw new ApiError(409, "A service with this name already exists.");
    }

    const service = await Service.create({
      ...req.body,
      slug: await uniqueSlug(Service, req.body.name),
      active: req.body.active ?? true,
    });
    res.status(201).json({ success: true, service });
  })
);

// PUT /api/services/:id
router.put(
  "/:id",
  validate({ params: idParam, body: serviceSchema }),
  asyncHandler(async (req, res) => {
    const service = await Service.findById(req.params.id);
    if (!service) throw new ApiError(404, "Service not found.");

    const duplicate = await Service.exists({ name: req.body.name, _id: { $ne: service._id } });
    if (duplicate) throw new ApiError(409, "A service with this name already exists.");

    const previousName = service.name;
    Object.assign(service, req.body);

    // older services get their page address the first time they are edited.
    // Existing addresses never change, so shared links keep working.
    if (!service.slug) service.slug = await uniqueSlug(Service, service.name, service._id);

    await service.save();

    // Requests and feedback remember the service by name, so a rename must follow them.
    // The page address (slug) is NOT changed, so shared links keep working.
    if (previousName !== service.name) {
      await Promise.all([
        Request.updateMany({ service: previousName }, { service: service.name }),
        Feedback.updateMany({ service: previousName }, { service: service.name }),
      ]);
    }

    res.json({ success: true, service });
  })
);

// PATCH /api/services/:id/toggle  -> activate / deactivate
router.patch(
  "/:id/toggle",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const service = await Service.findById(req.params.id);
    if (!service) throw new ApiError(404, "Service not found.");
    service.active = !service.active;
    await service.save();
    res.json({ success: true, service });
  })
);

// DELETE /api/services/:id
router.delete(
  "/:id",
  validate({ params: idParam }),
  asyncHandler(async (req, res) => {
    const service = await Service.findById(req.params.id);
    if (!service) throw new ApiError(404, "Service not found.");

    // Safe delete: never remove a service that customers are still waiting on
    const openRequests = await Request.countDocuments({
      service: service.name,
      status: { $in: ["Pending", "Accepted", "In Progress"] },
    });

    if (openRequests > 0) {
      throw new ApiError(
        409,
        `This service has ${openRequests} open request(s). Complete or reject them first, or deactivate the service instead.`
      );
    }

    await service.deleteOne();
    res.json({ success: true, message: "Service deleted." });
  })
);

export default router;
