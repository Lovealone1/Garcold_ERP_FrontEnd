"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { apiErrorMessage, supportIdPattern } from "@/lib/apiError";
import Button from "@mui/material/Button";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

type Severity = "success" | "info" | "warning" | "error";
type Notice = { id: number; supportId?: string; message: React.ReactNode; severity: Severity; autoHideDuration: number };

type Ctx = {
  notify: (msg: unknown, opts?: { severity?: Severity; autoHideDuration?: number }) => void;
  success: (msg: unknown, ms?: number) => void;
  info: (msg: unknown, ms?: number) => void;
  warning: (msg: unknown, ms?: number) => void;
  error: (msg: unknown, ms?: number) => void;
};

const NotificationsContext = createContext<Ctx | null>(null);

export function useNotifications(): Ctx {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error("useNotifications must be used within <NotificationsProvider/>");
  return ctx;
}

const MAX_STACK = 4;
const DEFAULT_MS = 4000;

function SupportMessage({ message, id }: { message: string; id: string }) {
  const [label, setLabel] = useState("Copiar ID");
  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setLabel("ID copiado");
    } catch {
      setLabel("Selecciona el ID para copiarlo");
    }
  }

  return (
    <>
      {message}
      <div style={{ fontSize: "0.8rem", userSelect: "text" }}>ID de soporte: {id}</div>
      <Button color="inherit" size="small" onClick={copy}>{label}</Button>
    </>
  );
}

function coerceMessage(input: unknown): React.ReactNode {
  if (input == null) return "";
  const message = apiErrorMessage(input) ?? (input instanceof Error ? input.message :
    typeof input === "string" || typeof input === "number" ? String(input) :
    apiErrorMessage({ response: { data: Array.isArray(input) ? { detail: input } : input } }));
  const match = message?.match(supportIdPattern);
  return match && message
    ? <SupportMessage message={message.slice(0, match.index)} id={match[1]} />
    : message;
}

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [stack, setStack] = useState<Notice[]>([]);

  const notify = useCallback(
    (message: unknown, opts?: { severity?: Severity; autoHideDuration?: number }) => {
      const supportId = typeof message === "string" ? message.match(supportIdPattern)?.[1] : undefined;
      const item: Notice = {
        supportId,
        id: Date.now() + Math.random(),
        message: coerceMessage(message),
        severity: opts?.severity ?? "info",
        autoHideDuration: opts?.autoHideDuration ?? (opts?.severity === "error" ? 12000 : DEFAULT_MS),
      };
      setStack((s) => {
        // A hook and its form can both report the same failed request.
        if (supportId && s.some(n => n.supportId === supportId)) return s;
        const next = [...s, item];
        return next.length > MAX_STACK ? next.slice(next.length - MAX_STACK) : next;
      });
    },
    []
  );

  const value = useMemo<Ctx>(
    () => ({
      notify,
      success: (m, ms) => notify(m, { severity: "success", autoHideDuration: ms }),
      info: (m, ms) => notify(m, { severity: "info", autoHideDuration: ms }),
      warning: (m, ms) => notify(m, { severity: "warning", autoHideDuration: ms }),
      error: (m, ms) => notify(m, { severity: "error", autoHideDuration: ms }),
    }),
    [notify]
  );

  const handleClose = (id: number, _: any, reason?: string) => {
    if (reason === "clickaway") return;
    setStack((s) => s.filter((n) => n.id !== id));
  };

  return (
    <NotificationsContext.Provider value={value}>
      {children}

      {stack.slice(0, 1).map((n) => (
        <Snackbar
          key={n.id}
          open
          autoHideDuration={n.autoHideDuration}
          onClose={(e, r) => handleClose(n.id, e, r)}
          anchorOrigin={{ vertical: "top", horizontal: "center" }}
          sx={{
            zIndex: 9999,
            pointerEvents: "none",
            "& .MuiPaper-root": { pointerEvents: "auto" },
            mt: "8px",
          }}
        >
          <Alert
            variant="filled"
            severity={n.severity}
            onClose={(e) => handleClose(n.id, e)}
            sx={{
              width: "min(440px, calc(100vw - 32px))",
              maxHeight: "75vh", overflowY: "auto",
              "& .MuiAlert-message": { whiteSpace: "pre-line", overflowWrap: "anywhere" },
            }}
          >
            {n.message}
          </Alert>
        </Snackbar>
      ))}
    </NotificationsContext.Provider>
  );
}
