import { loadEnvConfig } from "@next/env";
import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";

const projectDir = process.cwd();
loadEnvConfig(projectDir);

const remoteImagePatterns = [];
if (process.env.NEXT_PUBLIC_CACHE_USER_AVATARS === "true") {
  remoteImagePatterns.push({
    hostname: "*.googleusercontent.com",
  });
}
if (process.env.AWS_S3_BUCKET_NAME) {
  const bucket = process.env.AWS_S3_BUCKET_NAME;
  if (!bucket.includes(".")) {
    // vhost style
    remoteImagePatterns.push({
      hostname: `${bucket}.s3.us-west-2.amazonaws.com`,
    });
  } else {
    // have to use path style
    remoteImagePatterns.push({
      hostname: "s3.us-west-2.amazonaws.com",
      pathname: `/${bucket}/**`,
    });
  }
}

// A build's id is when it was built, in ms since the epoch: a snapshot can
// tell it's from another build, and the profile page says when this one was.
const buildId = String(Date.now());

const dockerBuild = process.env.DOCKER_BUILD === "true";

const nextConfig: NextConfig = {
  output: "standalone",
  env: { NEXT_PUBLIC_BUILD_ID: buildId },
  poweredByHeader: false,
  reactCompiler: true,
  experimental: {
    turbopackRustReactCompiler: true,
    // Docker builds start empty, so nothing would ever read this cache.
    turbopackFileSystemCacheForBuild: !dockerBuild,
  },
  deprecated: {
    // Strict matching 404s every page outside (private) in dev, because of the
    // catch-all in its @screen slot: https://github.com/vercel/next.js/issues/99830
    looseRouteMatching: true,
  },
  typescript: {
    // PR CI type-checks; Docker builds skip it to save time.
    ignoreBuildErrors: dockerBuild,
  },
  images: {
    remotePatterns: remoteImagePatterns,
  },
  headers() {
    return [
      {
        source: "/:name(sw|service-worker).js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=UTF-8",
          },
        ],
      },
    ];
  },
  // Next runs with React's StrictMode by default - this can disable it.
  // reactStrictMode: false,
  async redirects() {
    return [
      {
        source: "/library",
        destination: "/recipes",
        permanent: false,
      },
      {
        source: "/library/recipe/:id",
        destination: "/recipes/:id",
        permanent: false,
      },
      {
        source: "/plan",
        destination: "/planner",
        permanent: false,
      },
      {
        source: "/plan/:pid/bucket/:bid",
        destination: "/planner/cook/bucket/:pid/:bid",
        permanent: false,
      },
      {
        source: "/library/recipe/:id/edit",
        destination: "/recipes/:id/edit",
        permanent: false,
      },
      {
        source: "/library/recipe/:id/make-copy",
        destination: "/recipes/:id",
        permanent: false,
      },
      {
        source: "/shop",
        destination: "/shopping",
        permanent: false,
      },
      {
        source: "/add",
        destination: "/recipes/new",
        permanent: false,
      },
      {
        source: "/tasks",
        destination: "/planner",
        permanent: false,
      },
      {
        source: "/user-profile",
        destination: "/profile",
        permanent: false,
      },
      {
        source: "/pantry-item-admin",
        destination: "/pantry",
        permanent: false,
      },
      {
        source: "/foodinger",
        destination: "/",
        permanent: false,
      },
      {
        source: "/welcome",
        destination: "/",
        permanent: false,
      },
    ];
  },
};

export default withSerwist(nextConfig);
