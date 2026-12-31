import { expect } from "chai";
import config from "config";
import proxyquire from "proxyquire";
import { mockRes } from "sinon-express-mock";
import { OAUTH_STATE_TTL_MS } from "../../main/oauth2/oauth-state";

describe("OAuth state transactions", () => {
  it("should set distinct browser bindings in host-only cookies on HTTPS", async () => {
    const { setOAuthState } = proxyquire("../../main/oauth2/oauth-state", {
      config: {
        get: (key: string) => key === "security.secure_auth_cookie_enabled" ? "true" : config.get(key),
        has: (key: string) => config.has(key),
      },
    });
    const firstResponse = mockRes();
    const secondResponse = mockRes();

    const [first, second] = await Promise.all([setOAuthState(firstResponse), setOAuthState(secondResponse)]);
    const [firstName, firstBinding, options] = firstResponse.cookie.firstCall.args;
    const [secondName, secondBinding] = secondResponse.cookie.firstCall.args;

    expect(first).to.match(/^[a-f0-9]{64}$/);
    expect(second).to.match(/^[a-f0-9]{64}$/);
    expect(first).not.to.equal(second);
    expect(firstName).to.equal(`__Host-oauth-state-${first}`);
    expect(secondName).to.equal(`__Host-oauth-state-${second}`);
    expect(firstBinding).to.match(/^[a-f0-9]{64}$/);
    expect(firstBinding).not.to.equal(first);
    expect(firstBinding).not.to.equal(secondBinding);
    expect(options).to.deep.equal({
      httpOnly: true, maxAge: OAUTH_STATE_TTL_MS, path: "/", sameSite: "lax", secure: true,
    });
  });

  it("should consume a state only once across independent Redis clients", async () => {
    const isolated = proxyquire.noPreserveCache();
    const firstInstance = isolated("../../main/oauth2/oauth-state", {});
    const secondInstance = isolated("../../main/oauth2/oauth-state", {});
    isolated.preserveCache();
    const issuance = mockRes();
    const state = await firstInstance.setOAuthState(issuance);
    const [name, binding] = issuance.cookie.firstCall.args;
    const request = { cookies: { [name]: binding } };

    expect(await secondInstance.consumeOAuthState({ cookies: { [name]: "a".repeat(64) } }, mockRes(), state))
      .to.be.false;
    expect(await secondInstance.consumeOAuthState(request, mockRes(), state)).to.be.true;
    expect(await firstInstance.consumeOAuthState(request, mockRes(), state)).to.be.false;

    const concurrentIssuance = mockRes();
    const concurrentState = await firstInstance.setOAuthState(concurrentIssuance);
    const [concurrentName, concurrentBinding] = concurrentIssuance.cookie.firstCall.args;
    const concurrentRequest = { cookies: { [concurrentName]: concurrentBinding } };
    const results = await Promise.all([
      firstInstance.consumeOAuthState(concurrentRequest, mockRes(), concurrentState),
      secondInstance.consumeOAuthState(concurrentRequest, mockRes(), concurrentState),
    ]);

    expect(results).to.have.members([true, false]);
  });
});
