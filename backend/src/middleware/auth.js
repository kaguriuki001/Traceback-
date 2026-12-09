import jwt from "jsonwebtoken";

export const KSG_EMAIL_DOMAIN = "ksg.ac.ke";

export function isKsgEmail(email) {
  const e = String(email || "").toLowerCase().trim();
  return e.endsWith("@ksg.ac.ke") || e.endsWith(".ksg.ac.ke");
}

export const protect = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ msg: "No token, auth denied" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ msg: "Token is not valid" });
  }
};

export const requireKsgEmail = (req, res, next) => {
  if (req.user?.role === "admin") return next();
  if (!isKsgEmail(req.user?.email)) {
    return res.status(403).json({ msg: "Only @ksg.ac.ke email accounts can post or claim. Login or register with your KSG email." });
  }
  next();
};

export const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin")
    return res.status(403).json({ msg: "Admin privilege required" });
  next();
};
