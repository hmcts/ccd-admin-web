import { type Locator, type Page } from "@playwright/test";

export interface AdminMenuItem {
  link: Locator;
  expectedPath: string;
  pageMarker: Locator;
}

export class AdminWebPage {
  readonly authenticatedMarker: Locator;
  readonly body: Locator;
  readonly govukServiceNavigation: Locator;
  readonly importDefinitionLink: Locator;
  readonly menuItems: readonly AdminMenuItem[];
  readonly logoutLink: Locator;

  constructor(readonly page: Page) {
    this.authenticatedMarker = page.locator("#currentUser");
    this.body = page.locator("body");
    this.govukServiceNavigation = page.locator('[data-module="govuk-service-navigation"]');
    this.importDefinitionLink = page.locator('a[href="/import"]');
    this.menuItems = [
      {
        link: this.importDefinitionLink,
        expectedPath: "/import",
        pageMarker: page.locator('form[action="/import"] #file'),
      },
      {
        link: page.locator('a[href="/reindex"]'),
        expectedPath: "/reindex",
        pageMarker: page.locator("#caseType"),
      },
      {
        link: page.locator('a[href="/jurisdiction?dest=userprofiles"]'),
        expectedPath: "/jurisdiction?dest=userprofiles",
        pageMarker: page.locator("#selectJurisdiction"),
      },
      {
        link: page.locator('a[href="/user-roles"]'),
        expectedPath: "/user-roles",
        pageMarker: page.locator('a[href="/create-user-role-form?save=create"]'),
      },
      {
        link: page.locator('a[href="/jurisdiction?dest=definitions"]'),
        expectedPath: "/jurisdiction?dest=definitions",
        pageMarker: page.locator("#selectJurisdiction"),
      },
      {
        link: page.locator('a[href="/elasticsearch"]'),
        expectedPath: "/elasticsearch",
        pageMarker: page.locator("#index-btn"),
      },
      {
        link: page.locator('a[href="/globalsearch"]'),
        expectedPath: "/globalsearch",
        pageMarker: page.locator("#index-btn"),
      },
      {
        link: page.locator('a[href="/welshDictionary"]'),
        expectedPath: "/welshDictionary",
        pageMarker: page.locator("#index-btn"),
      },
      {
        link: page.locator('a[href="/manageWelshDictionary"]'),
        expectedPath: "/manageWelshDictionary",
        pageMarker: page.locator('form[action="/manageWelshDictionary"] #file'),
      },
    ];
    this.logoutLink = page.locator(".govuk-generic-header").getByRole("link", { name: "Logout", exact: true });
  }

  async goto(): Promise<void> {
    await this.page.goto("/", { waitUntil: "domcontentloaded" });
  }

  async govukFrontendAssetLoads(): Promise<boolean> {
    const response = await this.page.request.get("/js/govuk-frontend.min.js");
    return response.ok() && (await response.text()).includes("initAll");
  }

  async staticAssetsLoad(): Promise<boolean> {
    const assetPaths = [
      "/stylesheets/app.css",
      "/js/jquery.min.js",
      "/js/jquery.validate.min.js",
      "/js/govuk-frontend.min.js",
      "/favicon.ico",
    ];
    const responses = await Promise.all(assetPaths.map((assetPath) => this.page.request.get(assetPath)));
    return responses.every((response) => response.ok());
  }

  async openImportDefinition(): Promise<void> {
    await this.importDefinitionLink.click();
  }

  async openMenuItem(menuItem: AdminMenuItem): Promise<void> {
    await menuItem.link.click();
  }

  async logout(): Promise<void> {
    await this.logoutLink.click();
  }
}
