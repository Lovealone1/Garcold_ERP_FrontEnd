import axios from "axios";

type Fields = Record<string, unknown>;

function fields(value: unknown): Fields {
  return value && typeof value === "object" ? value as Fields : {};
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

const labels: Record<string, string> = {
  amount: "Importe", quantity: "Cantidad", unit_price: "Precio unitario",
  customer_id: "Cliente", bank_id: "Banco", product_id: "Producto",
  supplier_id: "Proveedor", status_id: "Estado", sale_date: "Fecha de venta",
  purchase_date: "Fecha de compra", cart: "Carrito", items: "Productos",
};

function validationMessage(issue: unknown) {
  const { loc, msg } = fields(issue);
  const path = Array.isArray(loc) ? loc
    .filter(part => !["body", "query", "path", "header"].includes(part))
    .map(part => typeof part === "number" ? "#" + (part + 1)
      : Object.hasOwn(labels, part) ? labels[part] : text(part).replaceAll("_", " "))
    .filter(Boolean).join(" · ") : "";
  const reason = text(msg) || text(issue);
  return path && reason ? path + ": " + reason : reason;
}

const fallback: Record<string, string> = {
  SALE_BELOW_COST: "El precio de venta es inferior al costo de compra.",
  SALE_STOCK: "No hay suficientes existencias para completar la venta.",
  AUTH_INVALID: "La sesión no es válida. Vuelve a iniciar sesión.",
  ACCESS_DENIED: "No tienes permiso para realizar esta operación.",
};

export const supportIdPattern = /\nID de soporte: ([a-zA-Z0-9_-]{1,128})$/;

/** Format an Axios failure without changing the response or exposing provider errors. */
export function apiErrorMessage(error: unknown): string | undefined {
  if (axios.isCancel(error)) return;
  const { response, code } = fields(error);
  if (!response) {
    if (code === "ECONNABORTED" || code === "ETIMEDOUT")
      return "La solicitud tardó demasiado. Verifica el resultado antes de repetirla.";
    if (code === "ERR_NETWORK" || (axios.isAxiosError(error) && error.request))
      return "No se recibió respuesta. Revisa tu conexión y verifica si se guardaron los cambios.";
    return;
  }

  const { data, status, headers } = fields(response);
  const body = fields(data);
  const header = fields(headers);
  const id = [body.error_id, header["x-error-id"], header["X-Error-ID"]]
    .map(text).find(value => /^[a-zA-Z0-9_-]{1,128}$/.test(value));
  const rule = text(body.code);
  const message = text(body.message);
  const detail = body.detail;
  let result: string;
  if (Number(status) >= 500) {
    // Only the new API contract supplies a public server-error message.
    result = rule && id && message ? message : "No se pudo completar la operación. Verifica el resultado antes de repetirla.";
  } else {
    const issues = Array.isArray(detail) ? detail.map(validationMessage).filter(Boolean).join("\n") : "";
    const known = Object.hasOwn(fallback, rule) ? fallback[rule] : "";
    result = ((status === 422 || rule === "REQUEST_INVALID") && issues) ||
      message || text(detail) || issues || known || "No se pudo procesar la solicitud.";
  }
  return id ? result + "\nID de soporte: " + id : result;
}
