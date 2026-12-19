import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders Christmas BookStore 2026 branding", () => {
  render(<App />);
  const brandElements = screen.getAllByText(/CHRISTMAS BOOKSTORE/i);
  expect(brandElements.length).toBeGreaterThan(0);
});
