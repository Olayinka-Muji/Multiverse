// Images and videos rarely change, so browsers keep them for a day and refresh quietly after that.
const keep = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];

export default {
  devIndicators: false,
  async headers() {
    return ["/thumbs/:path*", "/full/:path*", "/design/:path*", "/case/:path*", "/motion/:path*"].map((source) => ({ source, headers: keep }));
  },
};
