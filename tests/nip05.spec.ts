import { expect, test } from "@playwright/test";

test("NIP-05 resolves vastgoed with cross-origin access", async ({ request }) => {
  const response = await request.get("/.well-known/nostr.json?name=vastgoed");

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/json");
  expect(response.headers()["access-control-allow-origin"]).toBe("*");
  expect(await response.json()).toEqual({
    names: {
      vastgoed: "6760b43f2d80eb2fd7bd94a2bd0bcc8bb67169fec8f119b841952015d49194ee",
    },
  });
});
