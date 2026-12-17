import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/lib/auth-context";
import { DrinkStudioModal } from "@/components/DrinkStudioModal";

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{ui}</AuthProvider>
    </QueryClientProvider>
  );
}

describe("DrinkStudioModal", () => {
  it("validates required title and dynamically adds recipe components", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DrinkStudioModal open drink={null} onClose={vi.fn()} />);

    expect(screen.getByText(/Create Signature Drink/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /add layer/i }));
    expect(screen.getByLabelText("Ingredient 4 name")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /publish drink/i }));
    expect(await screen.findByText(/title must be at least 2 characters/i)).toBeInTheDocument();
  });
});
