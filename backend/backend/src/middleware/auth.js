import jwt from "jsonwebtoken";

export const protect = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ msg: "Sign in required" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ msg: "Session expired — please sign in again" });
  }
};

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ msg: "Sign in required" });
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ msg: `This action is for ${roles.join(" or ")} only` });
  }
  next();
};

export const adminOnly = authorize("admin");
export const staffOnly = authorize("admin", "staff");
