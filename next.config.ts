import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Reuse dynamic page segments client-side for 30s so hopping between
    // admin tabs doesn't re-fetch every time. Admin mutations still show
    // immediately — the server actions revalidatePath, which busts this.
    staleTimes: {
      dynamic: 30,
    },
  },
};

export default nextConfig;
