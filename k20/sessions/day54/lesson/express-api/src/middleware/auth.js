import { verifyAccessToken } from "../auth/tokens.js";

export function requireAuth(req, res, next) {
  try {
    ("refreshToken=99f0af766cf7b8d3f68d43f5088cb9ff8957eae90183e00d817cfb2fb6bca933; __next_hmr_refresh_hash__=3; wedding_studio=8IqfDxBnhP4FkBuRnl-xH-tfeLFh0c2K; wedding_designer=jnbyCXIBDXEA6qV30gjN9-dALuBaa0t07xOt8oYR8G4");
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
