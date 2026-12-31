import { describe, expect, it } from "vitest";
import { apiErrorMessage } from "./apiError";

describe("API error contract", () => {
  it("shows fields and one-based cart positions on validation errors", () => {
    const data = { code: "REQUEST_INVALID", message: "Revisa los datos", detail: [
      { loc: ["body", "cart", 1, "quantity"], msg: "Debe ser mayor que 0." },
      { loc: ["body", "bank_id"], msg: "Campo obligatorio." },
    ] };
    expect(apiErrorMessage({ response: { status: 422, data } })).toBe(
      "Carrito · #2 · Cantidad: Debe ser mayor que 0.\nBanco: Campo obligatorio."
    );
  });

  it("supports legacy details and codes without text", () => {
    expect(apiErrorMessage({ response: { data: { detail: "Sin saldo" } } })).toBe("Sin saldo");
    expect(apiErrorMessage({ response: { data: { code: "SALE_STOCK" } } })).toContain("existencias");
  });

  it("never prints raw server errors or HTML", () => {
    for (const data of ["<html>secret</html>", { detail: "secret", message: "secret" }]) {
      expect(apiErrorMessage({ response: { status: 502, data } })).not.toContain("secret");
    }
    const data = { message: "No se pudo finalizar la venta.", code: "FINALIZE_SALE", detail: "secret", error_id: "abc" };
    expect(apiErrorMessage({ response: { status: 500, data } })).toBe(data.message + "\nID de soporte: abc");
  });

  it("distinguishes connection issues from timeouts", () => {
    expect(apiErrorMessage({ code: "ERR_NETWORK" })).toContain("conexión");
    expect(apiErrorMessage({ code: "ECONNABORTED" })).toContain("tardó");
  });
});
