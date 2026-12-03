import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { User } from "./models/User.js";
import { Service } from "./models/Service.js";
import { uniqueSlug } from "./utils/slug.js";

// The 10 public services. "price" is the starting price.
// legacyNames: older names of the same service, so existing records are updated, not duplicated.
const SERVICE_DEFINITIONS = [
  {
    slug: "web-development",
    name: "Web Development",
    category: "Development",
    icon: "globe",
    price: 10000,
    duration: "7–15 Days",
    objective:
      "To design and develop responsive, user-friendly websites that help businesses establish their online presence.",
    description:
      "Custom business websites that look great on every device, load quickly and are easy to manage.",
  },
  {
    slug: "ui-ux-design",
    name: "UI/UX Design",
    category: "Design",
    icon: "palette",
    price: 8000,
    duration: "5–10 Days",
    objective:
      "To create intuitive, visually appealing interfaces that make digital products easy and enjoyable to use.",
    description:
      "User-focused design for websites and apps, from wireframes to polished screens that guide customers towards their goals.",
  },
  {
    slug: "mobile-app-development",
    name: "Mobile App Development",
    category: "Development",
    icon: "smartphone",
    price: 25000,
    duration: "20–40 Days",
    objective:
      "To build reliable, high-performing mobile applications that connect businesses with their customers on any device.",
    description:
      "End-to-end Android and iOS app development, from idea and design to launch, tailored to your business needs.",
  },
  {
    slug: "digital-marketing",
    name: "Digital Marketing",
    category: "Marketing",
    icon: "megaphone",
    price: 6000,
    duration: "15–30 Days",
    objective:
      "To grow brand visibility and attract the right customers through targeted online campaigns.",
    description:
      "Planned campaigns across social media, search and email that increase reach, engagement and enquiries.",
  },
  {
    slug: "seo-optimization",
    name: "SEO Optimization",
    category: "Marketing",
    icon: "search",
    price: 5000,
    duration: "10–20 Days",
    objective:
      "To improve search engine rankings so more potential customers can find your business online.",
    description:
      "Keyword research, on-page improvements and content guidance that help your website appear higher in search results.",
  },
  {
    slug: "software-development",
    name: "Software Development",
    category: "Development",
    icon: "code",
    price: 30000,
    duration: "30–60 Days",
    objective:
      "To deliver custom software solutions that streamline operations and solve specific business challenges.",
    description:
      "Tailor-made business software built around your processes, designed to be dependable, secure and easy to maintain.",
  },
  {
    slug: "it-support-and-maintenance",
    name: "IT Support and Maintenance",
    legacyNames: ["Technical Support"],
    category: "Support",
    icon: "wrench",
    price: 3000,
    duration: "1–7 Days",
    objective:
      "To keep business systems running smoothly through prompt technical support and regular maintenance.",
    description:
      "Dependable help for everyday technical issues, plus regular checks and updates that prevent problems before they affect your work.",
  },
  {
    slug: "data-analytics",
    name: "Data Analytics",
    category: "Analytics",
    icon: "chart",
    price: 12000,
    duration: "10–20 Days",
    objective: "To turn business data into clear insights that support better, faster decisions.",
    description:
      "Data collection, analysis and clear dashboards and reports that reveal trends and opportunities in your business.",
  },
  {
    slug: "cybersecurity-services",
    name: "Cybersecurity Services",
    category: "Security",
    icon: "shield",
    price: 15000,
    duration: "7–20 Days",
    objective:
      "To protect business systems and customer information from online threats and security risks.",
    description:
      "Security reviews, risk assessments and practical protection measures that keep your systems and data safe.",
  },
  {
    slug: "cloud-services",
    name: "Cloud Services",
    category: "Cloud",
    icon: "cloud",
    price: 12000,
    duration: "7–15 Days",
    objective:
      "To help businesses move to the cloud for flexible, secure and cost-effective operations.",
    description:
      "Cloud setup, migration and management that make your applications and data more flexible, reliable and secure.",
  },
];

async function seedServices() {
  for (const definition of SERVICE_DEFINITIONS) {
    const { legacyNames = [], ...data } = definition;

    const existing = await Service.findOne({
      $or: [{ slug: data.slug }, { name: { $in: [data.name, ...legacyNames] } }],
    });

    if (!existing) {
      await Service.create({ ...data, active: true });
      console.log(`Seed: service added (${data.name})`);
      continue;
    }

    // An older record from before this upgrade has no slug: bring it up to date ONCE.
    // Records that already have a slug are left alone, so admin edits are never overwritten.
    if (!existing.slug) {
      Object.assign(existing, data);
      await existing.save();
      console.log(`Seed: service updated (${data.name})`);
    }
  }

  // Any other older service (added by the admin) gets a page address too
  const withoutSlug = await Service.find({
    $or: [{ slug: { $exists: false } }, { slug: null }, { slug: "" }],
  });
  for (const service of withoutSlug) {
    service.slug = await uniqueSlug(Service, service.name, service._id);
    await service.save();
  }
}

// Safe to run many times: it only creates or fixes what is missing.
export async function seedDefaults() {
  // 1. First admin account (from .env)
  if (env.adminEmail && env.adminPassword) {
    if (env.adminPassword.length < 8) {
      console.warn("Seed: ADMIN_PASSWORD must be at least 8 characters. Admin not created.");
    } else if (!(await User.exists({ email: env.adminEmail }))) {
      await User.create({
        name: env.adminName,
        email: env.adminEmail,
        phone: "",
        password: await bcrypt.hash(env.adminPassword, 12),
        role: "admin",
      });
      console.log(`Seed: admin account created (${env.adminEmail})`);
    }
  } else if (!(await User.exists({ role: "admin" }))) {
    console.warn("Seed: no admin exists. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.");
  }

  // 2. Optional demo customer (development only)
  if (env.seedDemoCustomer && !env.isProd && !(await User.exists({ email: "customer@clario.com" }))) {
    await User.create({
      name: "Demo Customer",
      email: "customer@clario.com",
      phone: "9876543210",
      password: await bcrypt.hash("Customer123", 12),
      role: "customer",
    });
    console.log("Seed: demo customer created (customer@clario.com / Customer123)");
  }

  // 3. The 10 services
  await seedServices();
}

// `npm run seed`
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  connectDB()
    .then(seedDefaults)
    .then(() => mongoose.disconnect())
    .then(() => console.log("Seed complete."))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
