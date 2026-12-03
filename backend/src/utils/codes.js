import crypto from "node:crypto";
import { ApiError } from "./ApiError.js";

// Human friendly ids that match the frontend: CLR1234567, CMP..., FDB..., SUP..., NTF...
export const newCode = (prefix) => prefix + crypto.randomInt(1000000, 10000000);

export async function createWithCode(Model, prefix, data) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await Model.create({ ...data, code: newCode(prefix) });
    } catch (error) {
      if (error.code === 11000 && error.keyPattern?.code) continue; // id collision, retry
      throw error;
    }
  }
  throw new ApiError(500, "Could not generate a unique id. Please try again.");
}
