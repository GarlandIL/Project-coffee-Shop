import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RatioBlueprint } from "@/components/RatioBlueprint";

describe("RatioBlueprint", () => {
  it("computes gravimetric mL volumes and percentages for authenticated recipes", () => {
    render(
      <RatioBlueprint
        totalVolumeMl={240}
        recipe={[
          { name: "Double Ristretto", color: "#3D231A", parts: 1 },
          { name: "Steamed Oat Milk", color: "#EFE2CE", parts: 3 },
        ]}
      />
    );

    expect(screen.getByText("Double Ristretto")).toBeInTheDocument();
    expect(screen.getByText("Steamed Oat Milk")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
    expect(screen.getByText("75%")).toBeInTheDocument();
    expect(screen.getByText("60 mL")).toBeInTheDocument();
    expect(screen.getByText("180 mL")).toBeInTheDocument();
  });

  it("masks house component names when rendering public recipe payloads", () => {
    render(
      <RatioBlueprint
        totalVolumeMl={355}
        recipe={[
          { color: "#5F8A47", parts: 2 },
          { color: "#EFE5D5", parts: 2 },
        ]}
      />
    );

    expect(screen.getByText("Component 01")).toBeInTheDocument();
    expect(screen.getByText("Component 02")).toBeInTheDocument();
    expect(screen.getByText(/sign in with a staff account/i)).toBeInTheDocument();
  });
});
