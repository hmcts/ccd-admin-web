import { app } from "../../main/app";
import { expect } from "chai";
import { resolveRetrieveUserFor, optionallyResolveRetrieveServiceToken } from "../http-mocks/idam";
import { JSDOM } from "jsdom";
import mock from "nock";
import request from "supertest";
import config from "config";

describe("Jurisdiction page", () => {
  beforeEach(() => {
    mock.cleanAll();
  });

  describe("on Get /jurisdiction", () => {
    const CCD_IMPORT_ROLE = "ccd-import";

    it("Jurisdiction should redirect to IdAM login page when not authenticated", () => {
      return request(app)
        .get("/jurisdiction")
        .then((res) => {
          expect(res.statusCode).to.equal(302);
          expect(res.headers.location.startsWith(config.get("idam.web_public_url"))).to.be.true;
        });
    });

    it("should return jurisdiction list", () => {
      resolveRetrieveUserFor("1", CCD_IMPORT_ROLE);
      optionallyResolveRetrieveServiceToken();

      mock("http://localhost:4451")
        .get("/api/data/jurisdictions")
        .reply(200, [{ id: "jd_1", name: "Jurisdiction 1" }, { id: "jd_2", name: "Jurisdiction 2" }]);

      mock("http://localhost:4451")
        .get("/api/idam/adminweb/authorization")
        .reply(200, {});

      return request(app)
        .get("/jurisdiction")
        .set("Cookie", "accessToken=ey123.ey456")
        .then((res) => {
          expect(res.statusCode).to.equal(200);
          expect(res.text).to.contain("Jurisdiction 1");
          expect(res.text).to.contain("Jurisdiction 2");
          const dom = new JSDOM(res.text);
          const currentUserHiddenInput = dom.window.document.querySelector("#currentUser").getAttribute("value");
          expect (currentUserHiddenInput).not.to.be.empty;
          const user = JSON.parse(currentUserHiddenInput);
          expect (user.forename).to.equal("Test");
          expect (user.surname).to.equal("User");

        });
    });

    describe("service navigation", () => {
      beforeEach(() => {
        resolveRetrieveUserFor("1", CCD_IMPORT_ROLE);
        optionallyResolveRetrieveServiceToken();
        mock("http://localhost:4451")
          .get("/api/idam/adminweb/authorization")
          .reply(200, { canManageUserProfile: true, canManageDefinition: true })
          .get("/api/data/jurisdictions")
          .reply(200, [{ id: "jd_1", name: "Jurisdiction 1" }]);
      });

      function expectCurrentNavigation(response: request.Response, href: string) {
        expect(response.statusCode).to.equal(200);
        const { document } = new JSDOM(response.text).window;
        const activeItems = document.querySelectorAll(".govuk-service-navigation__item--active");
        expect(activeItems).to.have.lengthOf(1);
        const activeLink = activeItems[0]?.querySelector("a");
        expect(activeLink?.getAttribute("href")).to.equal(href);
        expect(activeLink?.getAttribute("aria-current")).to.equal("page");
        expect(activeLink?.querySelector("strong.govuk-service-navigation__active-fallback")).to.exist;
      }

      it("should mark only Manage User Profiles as current", async () => {
        const href = "/jurisdiction?dest=userprofiles";
        const response = await request(app).get(href).set("Cookie", "accessToken=ey123.ey456");

        expectCurrentNavigation(response, href);
      });

      it("should mark only Manage Definitions as current", async () => {
        const href = "/jurisdiction?dest=definitions";
        const response = await request(app).get(href).set("Cookie", "accessToken=ey123.ey456");

        expectCurrentNavigation(response, href);
      });
    });
  });
});
