import { verifyAccessToken } from "../auth/tokens.js";

export function requireAuth(req, res, next) {
  try {
    const accessToken = req.get("Cookie").split(" ")[1];
    if (!accessToken) {
      return res.status(401).send("The token is invalid or has expired.");
    }
    const user = verifyAccessToken(accessToken);
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).send("The token is invalid or has expired.");
  }
}

export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role))
      return res.status(403).send("Unauthorization");
    next();
  };
}

headers;
