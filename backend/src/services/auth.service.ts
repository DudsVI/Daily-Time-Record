import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

const supabase = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);

export const authService = {
  async verifyAccessToken(accessToken: string): Promise<{
    userId: string;
    email: string;
  }> {
    const { data, error } = await supabase.auth.getUser(accessToken);

    if (error || !data.user) {
      throw new AppError(401, "Invalid or expired session");
    }

    if (!data.user.email) {
      throw new AppError(403, "This account has no verified email");
    }

    return {
      userId: data.user.id,
      email: data.user.email,
    };
  },
};
