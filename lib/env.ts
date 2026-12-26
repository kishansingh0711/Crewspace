export const isProd = () => process.env.NODE_ENV === "production";
/** LOGIN_OTP=false is only for local testing. It is ignored on a live site. */
export const otpOff = () => process.env.LOGIN_OTP === "false" && !isProd();
