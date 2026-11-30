import rateLimit from "express-rate-limit";

const authLimitResponse = { message: "Too many requests. Please wait before trying again." };

export const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { message: "Too many failed sign-in attempts. Please try again in 15 minutes." },
});

export const registrationRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: authLimitResponse,
});
