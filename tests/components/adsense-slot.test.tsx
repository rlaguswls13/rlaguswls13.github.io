import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AdSenseSlot } from "@/components/ui/AdSenseSlot";

describe("AdSenseSlot", () => {
  it("renders nothing when client or slot is missing", () => {
    expect(
      renderToStaticMarkup(
        <AdSenseSlot client={null} slot="1111111111" placement="sidebar" />,
      ),
    ).toBe("");
    expect(
      renderToStaticMarkup(
        <AdSenseSlot client="ca-pub-9876543210123456" slot={null} placement="bottom" />,
      ),
    ).toBe("");
  });

  it("renders responsive auto format for sidebar and bottom placements", () => {
    for (const placement of ["sidebar", "bottom"] as const) {
      const html = renderToStaticMarkup(
        <AdSenseSlot
          client="ca-pub-9876543210123456"
          slot="1234567890"
          placement={placement}
        />,
      );

      expect(html).toContain(`data-ad-placement="${placement}"`);
      expect(html).toContain('aria-label="광고"');
      expect(html).toContain('class="adsbygoogle"');
      expect(html).toContain('data-ad-client="ca-pub-9876543210123456"');
      expect(html).toContain('data-ad-slot="1234567890"');
      expect(html).toContain('data-ad-format="auto"');
      expect(html).toContain('data-full-width-responsive="true"');
      expect(html).not.toContain('data-ad-layout="in-article"');
    }
  });

  it("renders fluid in-article format for mid-article placement", () => {
    const html = renderToStaticMarkup(
      <AdSenseSlot
        client="ca-pub-9876543210123456"
        slot="2222222222"
        placement="in-article"
      />,
    );

    expect(html).toContain('data-ad-placement="in-article"');
    expect(html).toContain('data-ad-client="ca-pub-9876543210123456"');
    expect(html).toContain('data-ad-slot="2222222222"');
    expect(html).toContain('data-ad-layout="in-article"');
    expect(html).toContain('data-ad-format="fluid"');
    expect(html).not.toContain('data-full-width-responsive="true"');
  });
});
