import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "https://workplus-api.udittiwari.in";
const SESSION_COOKIE = __ENV.SESSION_COOKIE || "";

export const options = {
  stages: [
    { duration: "20s", target: 10 },  // warm-up: 10 concurrent VUs
    { duration: "30s", target: 25 },  // normal load: 25 VUs
    { duration: "30s", target: 50 },  // moderate stress: 50 VUs
    { duration: "30s", target: 100 }, // high stress: 100 VUs
    { duration: "20s", target: 0 },   // cool-down
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"], // < 1% errors
    http_req_duration: ["p(95)<500", "p(99)<1000"],
  },
};

export default function () {
  const headers = {
    "Accept-Encoding": "br, gzip",
  };

  if (SESSION_COOKIE) {
    headers.Cookie = SESSION_COOKIE;
    const res = http.get(`${BASE_URL}/api/admin/overview`, { headers });
    check(res, {
      "status is 200 or 304": (r) => r.status === 200 || r.status === 304,
      "not rate-limited (429)": (r) => r.status !== 429,
    });
  } else {
    const res = http.get(`${BASE_URL}/api/health`, { headers });
    check(res, {
      "status is 200": (r) => r.status === 200,
      "not rate-limited (429)": (r) => r.status !== 429,
    });
  }

  sleep(0.2);
}
