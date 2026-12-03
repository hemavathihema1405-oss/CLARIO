import { isAdmin } from "../middleware/auth.js";
import { ApiError } from "./ApiError.js";
import { escapeRegex } from "./serialize.js";

// Builds a safe MongoDB filter from ?status=&priority=&search=
// - customers only ever see their own records
// - only plain strings are accepted, so query-operator injection (?status[$ne]=x) is ignored
export function buildListFilter(req, { searchFields, filterFields = ["status"] }) {
  const filter = {};
  if (!isAdmin(req.user)) filter.user = req.user._id;

  for (const key of filterFields) {
    const value = req.query[key];
    if (typeof value === "string" && value && value !== "All") filter[key] = value;
  }

  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 100) : "";
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = searchFields.map((field) => ({ [field]: regex }));
  }
  return filter;
}

// Finds a record by its public id (e.g. CLR1234567). Customers can only open their own.
export async function findForUser(Model, code, req) {
  const filter = { code };
  if (!isAdmin(req.user)) filter.user = req.user._id;

  const doc = await Model.findOne(filter);
  if (!doc) throw new ApiError(404, "Record not found.");
  return doc;
}
