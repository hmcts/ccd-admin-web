import { expect } from "chai";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Import audits table formatting", () => {
  const templatePath = resolve(__dirname, "../main/views/components/import-audits_inc.njk");
  const stylesheetPath = resolve(__dirname, "../main/public/stylesheets/app.scss");

  it("keeps the import audit table scoped to its layout styles", () => {
    const template = readFileSync(templatePath, "utf8");
    const stylesheet = readFileSync(stylesheetPath, "utf8");

    expect(template).to.include('<table class="govuk-table import-audits-table">');
    expect(stylesheet).to.match(/\.import-audits-table\s*\{[\s\S]*?width:\s*100%;[\s\S]*?table-layout:\s*fixed;/);
    expect(stylesheet).to.match(/th:nth-child\(1\),\s*td:nth-child\(1\)\s*\{\s*width:\s*20%;\s*\}/);
    expect(stylesheet).to.match(/th:nth-child\(2\),\s*td:nth-child\(2\)\s*\{\s*width:\s*20%;\s*\}/);
    expect(stylesheet).to.match(/th:nth-child\(3\),\s*td:nth-child\(3\)\s*\{\s*width:\s*25%;\s*\}/);
    expect(stylesheet).to.match(/th:nth-child\(4\),\s*td:nth-child\(4\)\s*\{\s*width:\s*35%;\s*\}/);
    expect(stylesheet).to.match(/overflow-wrap:\s*anywhere;/);
  });
});
