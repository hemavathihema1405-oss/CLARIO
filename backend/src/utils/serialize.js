// Shapes JSON output so it matches what the React pages already expect:
//   id (CLR123...), userEmail, customerName, date, createdAt, status ...
export function makeTransform({ withTime = false } = {}) {
  return (_doc, ret) => {
    ret.id = ret.code ?? String(ret._id);

    if (ret.createdAt) {
      const created = new Date(ret.createdAt);
      ret.date = withTime
        ? created.toLocaleString("en-IN")
        : created.toLocaleDateString("en-IN");
    }

    if ("attachmentPath" in ret) {
      ret.hasAttachment = Boolean(ret.attachmentPath);
      delete ret.attachmentPath;
    }

    delete ret._id;
    delete ret.__v;
    delete ret.submissionKey;
    delete ret.code;
    delete ret.password;
    delete ret.user;
    delete ret.request;
    return ret;
  };
}

export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Reads ?page and ?limit safely
export function getPaging(query, defaultLimit = 200) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(500, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}
