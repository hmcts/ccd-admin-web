import { expect, test } from "./fixtures";
import { GOVUK_ERROR_TEXT_COLOURS } from "../support/assertionData";
import { mockDefinitionFormNavigation } from "./mocks/form-navigation.mocks";
import { mockFormSubmission } from "./mocks/form-submission.mocks";

test.describe("definition administration UI - negative", () => {
  test.beforeEach(async ({ adminWebPage }) => {
    await adminWebPage.goto();
    await expect(adminWebPage.authenticatedMarker).toBeAttached();
  });

  test("rejects a definition without a description", async ({ definitionsPage, page }) => {
    const submission = await mockFormSubmission(page, "/createdefinition");
    const jurisdiction = await mockDefinitionFormNavigation(page);
    await definitionsPage.openJurisdictionSelection();

    await expect(definitionsPage.jurisdictionId).toHaveText(jurisdiction);
    await definitionsPage.submitButton.click();
    await expect(definitionsPage.descriptionValidationError).toHaveText("Enter a description");
    await expect(definitionsPage.descriptionValidationError).toHaveClass(/govuk-error-message/);
    const errorColour = await definitionsPage.descriptionValidationError.evaluate(
      (element) => getComputedStyle(element).color,
    );
    expect(GOVUK_ERROR_TEXT_COLOURS).toContain(errorColour);
    expect(submission.count).toBe(0);
  });

  test("requires a delete decision", async ({ deleteConfirmationPage, page }) => {
    await page.goto("/deleteitem?item=definition&jurisdictionId=PLAYWRIGHT&version=1");
    await expect(deleteConfirmationPage.heading).toHaveText("Confirm Delete Definition");

    await deleteConfirmationPage.submitButton.click();
    await expect(deleteConfirmationPage.validationError).toContainText("Please choose Yes or No");
  });
});
