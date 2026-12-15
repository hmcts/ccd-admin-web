import express from "express";
import config from "config";
import { accessTokenRequest } from "../oauth2/access-token-request";
import { consumeOAuthState } from "../oauth2/oauth-state";

export const COOKIE_ACCESS_TOKEN = "accessToken";
export const COOKIE_ID_TOKEN = "idToken";
const router = express.Router();

export const oauth2redirect = async (req: any, res: any, next: any) => {
  if (!(await consumeOAuthState(req, res, req.query.state))) {
    const error: any = new Error("Invalid OAuth2 state parameter");
    error.status = 400;

    return next(error);
  }

  if (!req.query.code) {
    const error: any = new Error("Unable to obtain access token - no OAuth2 code provided");
    error.status = 400;

    return next(error);
  }

  // On successfully obtaining a token, the redirect should go back to ourselves.
  // Note: This *must not* include any query string.
  const redirectUri = `${req.protocol}://${req.get("host")}${req.originalUrl}`
    .replace("https://", "").split("?", 1)[0];
  const result = await accessTokenRequest(req, redirectUri);
  if (req.session?.forceLogin) {
    delete req.session.forceLogin;
  }
  res.cookie(COOKIE_ID_TOKEN, result.id_token,
    {
      httpOnly: true,
      maxAge: result.expires_in * 1000,
      secure : config.get("security.secure_auth_cookie_enabled"),
    });
  res.cookie(COOKIE_ACCESS_TOKEN, result.access_token,
    {
      httpOnly: true,
      maxAge: result.expires_in * 1000,
      secure : config.get<boolean>("security.secure_auth_cookie_enabled"),
    });
  // Redirect to / (index)
  res.redirect(302, "/");
};

/* tslint:disable:no-default-export */
export default router.get("/oauth2redirect", oauth2redirect);
