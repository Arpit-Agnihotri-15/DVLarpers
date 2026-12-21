import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { account } from "../src/components/Account";
import { server } from "./setup";

test("a failed session lookup can be retried as a guest", async () => {
  server.use(
    http.post("*/api/account", () => new HttpResponse(null, { status: 503 }), {
      once: true,
    }),
    http.post("*/api/account", () => HttpResponse.json({ profile: null })),
  );
  await expect(account("session")).rejects.toThrow("503");
  await expect(account("session")).resolves.toBeNull();
});
