export const logIP = (req, res, next) => {
  req.ipAddress =
    req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
  next();
};
