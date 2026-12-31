import { vi, it, expect, afterEach } from "vitest";
import { renderHook, act, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NotificationsProvider } from "@/components/providers/NotificationsProvider";
import { useCreateVenta } from "@/hooks/ventas/useCreateVenta";
import { createSale } from "@/services/sales/sale.api";

vi.mock("@/services/sales/sale.api", () => ({ createSale: vi.fn() }));
afterEach(() => { vi.unstubAllGlobals(); });

it.each(["SALE_BELOW_COST", "SALE_STOCK"])("keeps the cart and lets the seller copy the ID for %s", async code => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const client = new QueryClient();
  const clearCart = vi.fn();
  const { result } = renderHook(() => useCreateVenta({ onSuccess: clearCart }), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>
        <NotificationsProvider>{children}</NotificationsProvider>
      </QueryClientProvider>
    ),
  });
  const message = code === "SALE_STOCK" ? "Producto #8: stock insuficiente." : "Producto #8: precio inferior al costo.";
  const data = { code, message, detail: "legacy", error_id: "id-123" };
  const failure = { response: { status: 400, data } };
  vi.mocked(createSale).mockRejectedValueOnce(failure);
  const items = [{ product_id: 1, quantity: 5, unit_price: 1200 }];
  await act(async () => {
    await expect(result.current.create({ items, customer_id: 1, bank_id: 2, status_id: 6 })).rejects.toBe(failure);
  });
  expect(clearCart).not.toHaveBeenCalled();
  expect(createSale).toHaveBeenCalledTimes(1);
  expect(result.current.loading).toBe(false);
  expect(screen.getByRole("alert")).toHaveTextContent(message);
  fireEvent.click(screen.getByRole("button", { name: /Copiar ID/i }));
  expect(await screen.findByText("ID copiado")).toBeVisible();
  expect(writeText).toHaveBeenCalledWith("id-123");
});
